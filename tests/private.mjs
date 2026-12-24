import { readFile } from "node:fs/promises";

/** What the publishing gate compares the site with. These files stay out of the repository. */
export const originals = ["portfolio/dist","resumes/generated/software","profile/work-email.local.txt","profile/private-words.local.json"];

const words = JSON.parse(await readFile("profile/private-words.local.json","utf8"));

/** The names that must not appear anywhere, as a visitor would read them. */
export const names = words.anywhere.map(word=>word.replaceAll("\\b",""));
/** A sentence that no page may say. */
export const phrase = words.text[0];
/** Everything private that a page or the name of a file could give away. */
export const secret = {text:RegExp([...words.anywhere,...words.text].join("|"),"i"),file:RegExp([...words.anywhere,...words.files].join("|"),"i")};
