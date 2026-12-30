// The book's own chapter titles. Summaries are written for the site from the published text of each chapter
// (al-islam.org/node/21181), not copied from it; the client or author should approve them before publishing.
// p: the chapter's own page, in read/ (made by read-build/chapter.py).
// Reading time: the chapter's word count, without footnotes, at 200 words a minute.
const EN = [
  { t: 'Introduction', m: 5, p: 'chapter-introduction.html', s: 'A 1990 conference in Montreal, where Islam’s treatment of women was fiercely debated, leads the author to ask what each faith really teaches. He compares their original sources, not the behaviour of followers.' },
  { t: 'Eve’s Fault?', m: 2, p: 'chapter-eves-fault.html', s: 'In Genesis, Eve is tempted, then tempts Adam, and childbirth pain follows. The Qur’an blames both equally, never makes Eve the temptress, and says both repented and were forgiven.' },
  { t: 'Eve’s Legacy', m: 7, p: 'chapter-eves-legacy.html', s: 'Jewish and Christian writers, from the Rabbis to Augustine and Luther, held Eve’s guilt against all women. The Qur’an asks the same faith and good deeds of men and women, and promises the same reward.' },
  { t: 'Shameful Daughters?', m: 3, p: 'chapter-shameful-daughters.html', s: 'The author sets Biblical and rabbinic regret at a daughter’s birth beside the Qur’an, which condemns burying infant girls, and the Prophet, who promised Paradise for raising daughters well.' },
  { t: 'Female Education?', m: 2, p: 'chapter-female-education.html', s: 'Some Rabbis barred women from studying the Torah, and St. Paul told them to keep silent in church. The Qur’an records Khawlah arguing her case with the Prophet, and her plea was accepted.' },
  { t: 'Unclean Impure Woman?', m: 2, p: 'chapter-unclean-impure-woman.html', s: 'Biblical law held that a menstruating woman was unclean and passed this on by touch. In Islam she lives normally; only intercourse and some acts of worship are paused.' },
  { t: 'Bearing Witness', m: 3, p: 'chapter-bearing-witness.html', s: 'The Qur’an asks for two women in place of one man in financial contracts, yet elsewhere a wife’s oath can overturn her husband’s. Early Jewish law did not accept women as witnesses.' },
  { t: 'Adultery', m: 3, p: 'chapter-adultery.html', s: 'All three faiths condemn adultery. In the Bible it turns on whether the woman is married; the Qur’an holds married men and married women to the same standard.' },
  { t: 'Vows', m: 3, p: 'chapter-vows.html', s: 'In the Bible a father or husband may cancel a woman’s vow. In Islam her vow is her own and binding, and no male relative can make it or annul it for her.' },
  { t: 'Wife’s Property?', m: 6, p: 'chapter-wifes-property.html', s: 'Jewish and, for centuries, Christian law gave a wife’s property and earnings to her husband. Islam leaves them hers, along with her marriage gift, her name and her legal standing.' },
  { t: 'Divorce', m: 13, p: 'chapter-divorce.html', s: 'Christianity rejects divorce and Jewish law leaves it in the husband’s hands. Islam allows it to both husband and wife, but only as a last resort, after every effort at repair.' },
  { t: 'Mothers', m: 4, p: 'chapter-mothers.html', s: 'The author finds little special honour for mothers in the Bible. The Qur’an places kindness to parents next to worship, and the Prophet named the mother three times before the father.' },
  { t: 'Female Inheritance?', m: 3, p: 'chapter-female-inheritance.html', s: 'Biblical law gave wives and mothers no share, and daughters only if there was no son. The Qur’an gives female relatives fixed shares; a son’s larger share goes with heavier duties.' },
  { t: 'Plight of Widows', m: 3, p: 'chapter-plight-of-widows.html', s: 'A childless widow in Biblical law inherited nothing and was bound to her husband’s brother. The Qur’an forbids inheriting women, and leaves widows free to remarry.' },
  { t: 'Polygamy', m: 12, p: 'chapter-polygamy.html', s: 'The Bible sets no limit on wives. The Qur’an allows up to four, only with justice, and the author argues it can answer real needs, such as a shortage of men after war.' },
  { t: 'The Veil', m: 8, p: 'chapter-the-veil.html', s: 'Head covering was long established among Jews and Christians. In the Qur’an, the author says, the veil is neither rank nor submission to men but modesty that protects women.' },
  { t: 'Epilogue', m: 10, p: 'chapter-epilogue.html', s: 'Do Muslim women enjoy these rights today? Often not, the author admits: many societies drifted into restrictive custom or imitation of the West. He calls for those rights to be restored.' },
];
/* another language has its own names and summaries (words.js in its folder) */
export const ENGLISH = EN;
export const CHAPTERS = window.WII?.chapters ? EN.map((c, i) => ({ ...c, ...window.WII.chapters[i] })) : EN;
