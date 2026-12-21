/* Fictional sample shared by first launch and the import preview. */
const WESSampleArticles = (() => {
 const articles = {
  zh: {
   name:'排版练习', title:'排版练习（示例文章）', summaryLabel:'摘要',
   digest:'一篇虚构短文，用来体验段落编辑、排版和预览。',
   body:[
    '这是一段虚构的排版练习文字，用于体验字体、颜色和阅读节奏。',
    '“阅读让我们发现新的想法。”（虚构引言）',
    '你可以尝试使用模板、编辑段落或插入图片。',
   ],
  },
  en: {
   name:'Layout practice', title:'Layout practice (sample article)', summaryLabel:'Summary',
   digest:'A fictional short article for trying paragraph editing, formatting, and preview.',
   body:[
    'Use this fictional paragraph to try different fonts, colors, and reading rhythms.',
    '“Reading helps us discover new ideas.” (Fictional quote)',
    'Try applying a template, editing a paragraph, or inserting an image.',
   ],
  },
  fr: {
   name:'Exercice de mise en page', title:'Exercice de mise en page (article exemple)', summaryLabel:'Résumé',
   digest:'Un court article fictif pour essayer l’édition des paragraphes, la mise en forme et l’aperçu.',
   body:[
    'Ce paragraphe fictif permet d’essayer différentes polices et couleurs, et d’ajuster le rythme de lecture.',
    '« La lecture nous aide à découvrir de nouvelles idées. » (Citation fictive)',
    'Essayez d’appliquer un modèle, de modifier un paragraphe ou d’insérer une image.',
   ],
  },
 };
 function article(language) {
  const {name,title,digest,summaryLabel,body}=Object.hasOwn(articles,language)?articles[language]:articles.zh;
  return {name,title,digest,summaryLabel,body:body.join('\n\n')+'\nhttps://example.com/'};
 }
 function markdown(language) {
  const sample=article(language);
  return `# ${sample.title}\n\n${sample.summaryLabel} : ${sample.digest}\n\n${sample.body}`;
 }
 return Object.freeze({article,markdown});
})();
