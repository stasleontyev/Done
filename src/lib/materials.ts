/** "Add materials": tell the user what we take from each file. */
export function materialsFeedback(files: { name: string }[]) {
  return files.map((f) => {
    const n = f.name.toLowerCase();
    const take = /deck|pitch|ppt|key/.test(n) ? "Story and claims: feeds Purpose and Onlyness"
      : /logo|svg|png|jpg|brand/.test(n) ? "Visual aesthetic: colors, shapes, what to keep"
      : /guide|book|pdf/.test(n) ? "Existing rules: what's intentional vs accidental"
      : "Context about how you work: feeds Values";
    return { file: f.name, take };
  });
}
