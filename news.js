'use strict';

const find = (selector, root = document) => root.querySelector(selector);
const page = find('#page');
const original = find('#story').cloneNode(true);
const brand = find('.brand').textContent;
const sections = {
  town: 'Город', incidents: 'Происшествия', society: 'Общество'
};
const labels = {
  ...sections, home: 'Все новости', archive: 'Архив', saved: 'Закладки',
  about: 'О газете', editors: 'Редакция', search: 'Поиск'
};
const copy = (selector, root = original) => find(selector, root).textContent;
const staff = {
  editor: 'Андерсон Фан',
  reporter: copy('.byline strong'),
  sports: 'Скорри Филд',
  photographer: copy('.photographer')
};
const mainStory = {
  ...original.dataset,
  title: copy('h1'),
  lead: copy('.lead'),
  image: find('figure img', original).getAttribute('src'),
  alt: find('figure img', original).alt,
  author: staff.reporter,
  caption: copy('figcaption'),
  text: copy('.copy')
};
const stories = [
  {
    id: 'school', section: 'society', published: '12-2*T09:05',
    title: 'В Городке отменили уроки после исчезновения четырёх детей',
    lead: 'По просьбе родителей городская школа отменила занятия на среду, 2* декабря. Пока идут поиски, многие боятся отпускать детей в школу одних.',
    image: new URL('assets/school.png', document.currentScript.src || document.baseURI).href,
    alt: 'Кирпичная школа с восемью арочными окнами. На тёмных дверях видна крылатая эмблема, над входом — табличка «ШКОЛА»',
    caption: 'Школа Городка. Фото из архива редакции',
    paragraphs: [
      'Как рассказали «Вестнику» в школьной канцелярии, родители начали звонить классным руководителям ещё во вторник вечером. В половине седьмого утра, когда стало известно, что за ночь детей так и не нашли, директор отменил занятия для всех классов.',
      '«У нас из кухни видно школьные ворота. Дочка с прошлого года ходит сама. Я обычно смотрю в окно, пока она дорогу не перейдёт. А сегодня я бы её одну даже до угла не отпустила», — рассказала «Вестнику» мать третьеклассницы.',
      'О том, состоятся ли уроки в четверг, классные руководители сообщат родителям сегодня вечером.'
    ], author: staff.reporter
  },
  mainStory
];

const menuButton = find('.menu-toggle');
const searchButton = find('.mobile-search');
const searchForm = find('#search-box');
const searchField = find('input', searchForm);
const viewer = find('#viewer');
const shareBox = find('#share-box');
const storageKey = 'hometown.saved';
let saved = new Set();
try {
  saved = new Set(JSON.parse(localStorage.getItem(storageKey) || '[]'));
} catch { /* Закладки остаются доступными до закрытия страницы. */ }

function dateLabel(story, brief = false) {
  const [day, time] = story.published.split('T');
  if (brief) return (day === '12-20' ? 'Вчера, ' : '') + time;
  return day.slice(3) + ' декабря, ' + time;
}

function element(name, className, text) {
  const node = document.createElement(name);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function storyLink(story, brief = false) {
  const link = element('a', brief ? 'brief' : 'result');
  link.href = '#' + story.id;
  const image = element('img');
  image.src = story.image;
  image.alt = '';
  const summary = element('div');
  const stamp = element('time', '', dateLabel(story, brief));
  stamp.dateTime = story.published.split('T')[1];
  summary.append(stamp, element(brief ? 'strong' : 'h2', '', story.title));
  if (!brief) summary.append(element('p', '', story.lead));
  link.append(image, summary);
  return link;
}

function updateSavedButton() {
  const button = find('[data-action="save"]', page);
  const marked = saved.has(find('article', page).dataset.id);
  button.setAttribute('aria-pressed', String(marked));
  button.title = marked ? 'Убрать из закладок' : 'Добавить в закладки';
  button.setAttribute('aria-label', button.title);
}

function setupMemo(picker) {
  const label = find('summary', picker);
  const options = [...picker.querySelectorAll('button, a')];
  const close = () => {
    picker.open = false;
    label.focus({preventScroll: true});
  };
  for (const option of options) option.onclick = close;
  picker.onkeydown = event => {
    if (event.key === 'Escape' && picker.open) {
      event.preventDefault();
      close();
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    picker.open = true;
    const order = event.key === 'ArrowDown' ? options : [...options].reverse();
    const next = order[order.indexOf(event.target) + 1] || order[0];
    next.focus();
  };
}

function dismissMemo(event) {
  const picker = find('.memo-picker[open]', page);
  if (picker && !picker.contains(event.target)) picker.open = false;
}
document.addEventListener('click', dismissMemo);
document.addEventListener('focusin', dismissMemo);

function showArticle(story) {
  const article = original.cloneNode(true);
  if (story === mainStory) {
    setupMemo(find('.memo-picker', article));
  } else {
    Object.assign(article.dataset, {id: story.id, section: story.section, published: story.published});
    const rubric = find('.rubric', article);
    rubric.href = '#' + story.section;
    rubric.textContent = sections[story.section];
    const stamp = find('time', article);
    stamp.dateTime = story.published.split('T')[1];
    stamp.textContent = dateLabel(story);
    find('h1', article).textContent = story.title;
    find('.lead', article).textContent = story.lead;
    const photo = find('figure img', article);
    Object.assign(photo, {src: story.image, alt: story.alt, width: 1536, height: 1024});
    find('figcaption', article).textContent = story.caption;
    find('.copy', article).replaceChildren(...story.paragraphs.map(text => element('p', '', text)));
    find('.byline', article).replaceChildren('Автор материала — ', element('strong', '', story.author));
  }
  page.replaceChildren(article);
  updateSavedButton();
}

function normalize(text) {
  return text.toLocaleLowerCase('ru').replaceAll('ё', 'е').replace(/[^а-яa-z0-9]+/gi, ' ').trim();
}

function listing(route, query) {
  const list = element('section', 'listing');
  list.append(element('h1', '', labels[route]));
  page.replaceChildren(list);
  if (route === 'about' || route === 'editors') {
    const body = element('div', 'copy');
    const paragraphs = route === 'about' ? [
      '«Вестник Городка» — еженедельная городская газета. По средам свежий номер можно купить в книжном магазине у ратуши и на почте. Городские новости мы публикуем на сайте каждый день.',
      'Перед вами выпуск за 2* декабря.'
    ] : [
      'Главный редактор — ' + staff.editor + '.',
      'Городские новости и происшествия — ' + staff.reporter + '. За спорт и городское хозяйство отвечает ' + staff.sports + '. Фотограф редакции — ' + staff.photographer + '.',
      'Редакция находится на втором этаже книжного магазина у ратуши. Приём читателей по будням с девяти утра до пяти вечера.'
    ];
    body.append(...paragraphs.map(text => element('p', '', text)));
    list.append(body);
    return;
  }
  const results = element('div');
  function fill(items) {
    results.replaceChildren(...items.map(story => storyLink(story)));
    if (!items.length) {
      const message = route === 'saved'
        ? 'Здесь появятся статьи, которые вы отметите значком закладки.'
        : 'По этому запросу ничего не найдено. Попробуйте другое слово или фамилию.';
      results.append(element('p', '', message));
      const all = element('a', 'more', 'Все новости');
      all.href = '#home';
      results.append(all);
    }
  }
  let items = stories;
  if (Object.hasOwn(sections, route)) items = stories.filter(story => story.section === route);
  if (route === 'saved') items = stories.filter(story => saved.has(story.id));
  if (route === 'search') {
    const terms = normalize(query).split(' ').filter(Boolean);
    items = stories.filter(story => {
      const text = normalize([story.title, story.lead, story.text, ...(story.paragraphs || []), story.author, story.caption, sections[story.section]].join(' '));
      return terms.length && terms.every(term => text.includes(term));
    });
    list.append(element('p', '', 'По запросу «' + query + '» найдено материалов — ' + items.length));
  }
  if (route === 'archive') {
    const days = new Set(stories.map(story => story.published.split('T')[0]));
    if (days.size > 1) {
      const label = element('label', '', 'Дата публикации');
      const date = element('select');
      date.append(new Option('Все даты', ''));
      for (const day of days) date.append(new Option(day.slice(3) + ' декабря', day));
      date.onchange = () => fill(stories.filter(story => story.published.startsWith(date.value)));
      label.append(date);
      list.append(label);
    }
  }
  list.append(results);
  fill(items);
}

function togglePanel(button, open) {
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  panel.classList.toggle('open', open);
  button.setAttribute('aria-expanded', String(open));
}

function render() {
  const [slug, params] = location.hash.slice(1).split('?');
  const story = stories.find(item => item.id === (slug || mainStory.id));
  const route = story ? story.id : Object.hasOwn(labels, slug) ? slug : 'home';
  togglePanel(menuButton, false);
  togglePanel(searchButton, false);
  for (const modal of document.querySelectorAll('dialog[open]')) modal.close();
  const query = new URLSearchParams(params).get('q')?.slice(0, 100) || '';
  searchField.value = route === 'search' ? query : '';
  if (story) showArticle(story);
  else listing(route, query);
  document.title = copy('h1', page) + ' — ' + brand;
  const current = story ? story.section : route;
  for (const link of document.querySelectorAll('.sections a, .quick a')) {
    if (link.hash === '#' + current) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  find('aside').hidden = route === 'home' || route === 'archive';
  const feed = stories.filter(item => item !== story).slice(0, 4);
  find('#feed').replaceChildren(...feed.map(item => storyLink(item, true)));
}

for (const button of [menuButton, searchButton]) {
  button.onclick = () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    togglePanel(button, open);
    if (open && button === searchButton) searchField.focus();
  };
}
searchForm.onsubmit = event => {
  event.preventDefault();
  const query = searchField.value.trim();
  if (!query) return searchField.focus();
  const hash = '#search?q=' + encodeURIComponent(query);
  if (location.hash === hash) render();
  else location.hash = hash;
};
find('.skip').onclick = event => {
  event.preventDefault();
  find('#content').focus();
  find('#content').scrollIntoView();
};
window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
  find('#content').focus({preventScroll: true});
});
document.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (link?.hash && link.hash === location.hash) {
    togglePanel(menuButton, false);
    togglePanel(searchButton, false);
    window.scrollTo(0, 0);
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !find('dialog[open]')) {
    for (const button of [menuButton, searchButton]) {
      if (button.getAttribute('aria-expanded') === 'true') {
        togglePanel(button, false);
        button.focus();
      }
    }
  }
});

let timeout;
function notify(message) {
  clearTimeout(timeout);
  find('#notice').textContent = message;
  timeout = setTimeout(() => { find('#notice').textContent = ''; }, 2400);
}
page.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const id = find('article', page).dataset.id;
  switch (button.dataset.action) {
    case 'save': {
      if (saved.has(id)) saved.delete(id);
      else saved.add(id);
      updateSavedButton();
      let status = saved.has(id) ? 'Статья добавлена в закладки' : 'Статья удалена из закладок';
      try {
        localStorage.setItem(storageKey, JSON.stringify([...saved]));
      } catch { status += ' до закрытия страницы'; }
      notify(status);
      break;
    }
    case 'print': window.print(); break;
    case 'zoom': {
      const img = find('img', button);
      const profile = button.closest('.profile');
      Object.assign(find('img', viewer), {src: img.src, alt: img.alt});
      viewer.classList.toggle('view-portrait', Boolean(profile));
      viewer.setAttribute('aria-label', profile ? copy('h3', profile) : 'Фотография');
      const caption = find('p', viewer);
      if (profile) {
        const name = element('strong', '', copy('h3', profile));
        caption.replaceChildren(name, ' · ' + copy('.stats', profile), element('br'), copy('p', profile));
      } else {
        caption.textContent = copy('figcaption', page);
      }
      viewer.showModal();
      break;
    }
    case 'share': {
      const url = new URL(location.href);
      url.hash = id;
      find('input', shareBox).value = url.href;
      find('p', shareBox).textContent = copy('h1', page);
      find('small', shareBox).textContent = url.protocol === 'file:' ? 'Это локальная ссылка. Она работает только на этом компьютере.' : '';
      shareBox.showModal();
      break;
    }
  }
});
for (const dialog of [viewer, shareBox]) {
  find('.close', dialog).onclick = () => dialog.close();
  dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
}
find('.copy-link').onclick = async () => {
  const input = find('input', shareBox);
  let copied = false;
  try {
    await navigator.clipboard.writeText(input.value);
    copied = true;
  } catch {
    input.focus();
    input.select();
    try { copied = document.execCommand('copy'); } catch { /* Доступно ручное копирование. */ }
  }
  find('small', shareBox).textContent = copied ? 'Ссылка скопирована' : 'Скопируйте выделенный текст.';
};
render();
