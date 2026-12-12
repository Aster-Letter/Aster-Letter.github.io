import { site } from './site';

const zhCN = {
  accessibility: { skip_to_content: '跳到主要内容', primary_navigation: '主导航', tags: '标签' },
  nav: { home: '首页', archive: '归档', writing: '写作', projects: '项目', about: '关于' },
  home: { title: '作品目录', preview: '作品预览', read: '阅读', project: '查看项目' },
  archive: { title: '归档', all: '全部', filter: '按类型筛选', description: '全部公开文章、写作、项目与建站记录。' },
  writing: { title: '写作', description: '小说、诗歌、散文与创作片段。' },
  projects: { title: '项目', description: '研究、课程、代码与创作项目。' },
  about: { title: '关于', description: site.description },
  common: {
    published: '发布', updated: '更新', series: '系列', project_period: '项目周期',
    present: '至今', links: '链接', empty: '暂无公开内容。',
    typst_outputs: '其他格式', read_html: 'HTML', open_pdf: 'PDF', source: '源文件',
  },
  types: { post: '文章', writing: '写作', project: '项目', log: '记录' },
  statuses: { seeded: '片段', 'in-progress': '进行中', finished: '已完成', archived: '已归档' },
  footer: { top: '返回顶部' },
};

const en: typeof zhCN = {
  accessibility: { skip_to_content: 'Skip to content', primary_navigation: 'Main navigation', tags: 'Tags' },
  nav: { home: 'Home', archive: 'Archive', writing: 'Writing', projects: 'Projects', about: 'About' },
  home: { title: 'Works', preview: 'Preview', read: 'Read', project: 'View project' },
  archive: { title: 'Archive', all: 'All', filter: 'Filter by type', description: 'All published work and site updates.' },
  writing: { title: 'Writing', description: 'Fiction, poetry, essays and fragments.' },
  projects: { title: 'Projects', description: 'Research, coursework, code and creative projects.' },
  about: { title: 'About', description: 'Aster’s writing, reviews and research.' },
  common: {
    published: 'Published', updated: 'Updated', series: 'Series', project_period: 'Period',
    present: 'Present', links: 'Links', empty: 'No public entries yet.',
    typst_outputs: 'Other formats', read_html: 'HTML', open_pdf: 'PDF', source: 'Source',
  },
  types: { post: 'Article', writing: 'Writing', project: 'Project', log: 'Log' },
  statuses: { seeded: 'Fragment', 'in-progress': 'In progress', finished: 'Finished', archived: 'Archived' },
  footer: { top: 'Back to top' },
};

export const ui = { 'zh-CN': zhCN, en };
export type UiLanguage = keyof typeof ui;
export const siteUi = ui[site.uiLanguage];
