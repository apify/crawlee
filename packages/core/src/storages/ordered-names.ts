import type { Dictionary } from '@crawlee/types';
import { AsyncQueue } from '@sapphire/async-queue';

import type { Configuration } from '../configuration.js';
import { serviceLocator } from '../service-locator.js';
import { KeyValueStore } from './key-value-store.js';
import { withDirectStorageAccess } from './transaction.js';

/*
 * Crawlers, and components created without an `id`, name their storages and records by creation order. A restarted
 * script that creates them in a different order, e.g. because it skips a crawler that has already finished, would
 * have them open each other's. So each such name is recorded with a description of its owner, and a mismatch throws.
 */
const OWNERS_KEY = 'CRAWLEE_PERSISTENCE_OWNERS';

const ID_HINT = 'Give each crawler, and each component you create yourself, a unique `id` option.';

const mutex = new AsyncQueue();

/** Names claimed in this process. A recorded name that is missing here was claimed before a restart. */
const claimedNames = new Set<string>();

const builders = new WeakMap<object, () => string>();

/**
 * Marks `component` as built by the owner that `describe` names, rather than created on its own.
 * @internal
 */
export function markBuiltBy<T extends object>(component: T, describe: () => string): T {
    builders.set(component, describe);
    return component;
}

/**
 * The owner description {@apilink claimOrderedName} records for a component.
 * @internal
 */
export function describeComponent(component: object): string {
    const builder = builders.get(component);
    return `${component.constructor.name} ${builder ? `of ${builder()}` : 'created on its own'}`;
}

/** What claims ordered names in this process, held weakly, each with an owner description it claims under. */
const liveOwners = new Set<{ object: WeakRef<object>; describe: (object: object) => string }>();

/**
 * Registers `object` as claiming under the owner description `describe` returns for it, so that a twin of it is
 * recognized before it has claimed anything. `describe` must not hold on to `object`, or it is never collected.
 * @internal
 */
export function registerOrderedOwner<T extends object>(object: T, describe: (object: T) => string): void {
    liveOwners.add({ object: new WeakRef(object), describe: describe as (object: object) => string });
}

function hasLiveTwin(owner: string): boolean {
    let count = 0;

    for (const entry of liveOwners) {
        const object = entry.object.deref();

        if (object === undefined) {
            liveOwners.delete(entry);
        } else if (entry.describe(object) === owner) {
            count++;
        }
    }

    return count > 1;
}

/**
 * Records `owner` for a storage or record name that comes from a creation order, and returns the name.
 *
 * `name` is either the name, or picks it from the names recorded so far. Warns if `owner` holds another name too, as
 * the two cannot be told apart then.
 *
 * @throws If the name is recorded for another owner, or if it is new while `owner` is recorded for a name nothing in
 * this process has claimed and nothing else alive in this process could claim under the same description.
 * @internal
 */
export async function claimOrderedName(
    owner: string,
    name: string | ((owners: Dictionary<string>) => string),
    configuration: Configuration = serviceLocator.getConfiguration(),
): Promise<string> {
    const store = await KeyValueStore.open(null, { configuration });

    // Serialized, so claims made at once don't drop each other's entries, and outside any transaction, as a rolled
    // back entry would let another owner take the name after a restart.
    await mutex.wait();
    return withDirectStorageAccess(async () => {
        const owners = (await store.getValue<Dictionary<string>>(OWNERS_KEY)) ?? {};
        const claimed = typeof name === 'string' ? name : name(owners);
        const recorded = owners[claimed];
        const lookalikes = Object.keys(owners).filter((key) => key !== claimed && owners[key] === owner);
        const previous = lookalikes.find((key) => !claimedNames.has(key));

        // Without a live twin, an unclaimed name of the same owner means its creation order changed. With one, the
        // twin may simply not have claimed it yet - they cannot be told apart, which the warning below covers.
        if (recorded !== undefined ? recorded !== owner : previous !== undefined && !hasLiveTwin(owner)) {
            const conflict =
                recorded !== undefined
                    ? `'${claimed}' belongs to the ${recorded}, not to this ${owner}`
                    : `this ${owner} would use a new '${claimed}' instead of its own '${previous}'`;

            throw new Error(
                'Crawlee names some storages and records by creation order, and the creation order, or the class or ' +
                    `routes of a crawler without an id, changed since they were created, e.g. after a restart: ${conflict}. ` +
                    `${ID_HINT} On storage left by a previous run, a newly given \`id\` starts from scratch. To drop the ` +
                    `recorded owners and start over, delete the \`${OWNERS_KEY}\` record from the default key-value store.`,
            );
        }

        if (lookalikes.length > 0) {
            // Once per crawler rather than per record: every owner a crawler has reads `<record> of <crawler>`.
            serviceLocator
                .getLogger()
                .warningOnce(
                    `There is more than one ${owner.replace(/^.*? of /, '')}, and Crawlee names their storages and records by creation order, ` +
                        `so it cannot tell them apart if a restart creates them in a different order. ${ID_HINT}`,
                );
        }

        claimedNames.add(claimed);

        if (recorded === undefined) {
            owners[claimed] = owner;
            await store.setValue(OWNERS_KEY, owners);
        }

        return claimed;
    }).finally(() => mutex.shift());
}
