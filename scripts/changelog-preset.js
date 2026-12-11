// Changelog preset for `lerna version` (see `changelogPreset` in lerna.json), based on the angular preset.
import createAngularPreset from 'conventional-changelog-angular';

// Other commit types show up only under BREAKING CHANGES, when they carry a breaking note.
const SECTIONS = new Set(['Features', 'Bug Fixes', 'Performance Improvements', 'Reverts']);

// The website compiles changelogs as MDX, where a bare HTML tag in a commit title breaks the build.
const escapeHtmlTags = (text) =>
    text
        .split(/(```[\s\S]*?```|`[^`\n]*`)/)
        .map((part, i) => (i % 2 ? part : part.replace(/<\/?[a-zA-Z][\w-]*>/g, '`$&`')))
        .join('');

function uniqueNotes(notes) {
    const seen = new Set();
    return notes.filter((note) => {
        const key = `${note.commit.scope ?? ''}\n${note.text}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

export default function createPreset(config) {
    const angular = createAngularPreset(config);
    const { transform, template } = angular.writer;

    return {
        ...angular,
        // RC releases write no changelog, so a stable release lists every change since the previous stable release.
        tags: { skipUnstable: true },
        parser: {
            ...angular.parser,
            headerPattern: /^(\w*)(?:\((.*)\))?!?: (.*)$/,
            breakingHeaderPattern: /^(\w*)(?:\((.*)\))?!: (.*)$/,
        },
        writer: {
            ...angular.writer,
            transform: (commit, context) => {
                const result = transform(commit, context);
                if (!result) return result;
                return {
                    ...result,
                    subject: typeof result.subject === 'string' ? escapeHtmlTags(result.subject) : result.subject,
                    notes: result.notes.map((note) => ({ ...note, text: escapeHtmlTags(note.text) })),
                };
            },
            template: (context) =>
                template({
                    ...context,
                    commitGroups: context.commitGroups.filter((group) => SECTIONS.has(group.title)),
                    noteGroups: context.noteGroups.map((group) => ({ ...group, notes: uniqueNotes(group.notes) })),
                }),
        },
    };
}
