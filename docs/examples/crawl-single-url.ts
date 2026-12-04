import { Impit } from 'impit';

// Get the HTML of a web page
const impit = new Impit({ browser: 'chrome' });
const response = await impit.fetch('https://www.example.com');
console.log(await response.text());
