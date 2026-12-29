/* the groups in every Index: a name and its chapters, counted from 0 */
const EN = [['Eve & her daughters', [0, 1, 2, 3, 4, 5]], ['Law & rights', [6, 7, 8, 9, 10]], ['Family & society', [11, 12, 13, 14, 15, 16]]];
export const THEMES = EN.map(([name, ids]) => [window.WII?.ui[name] ?? name, ids]);
