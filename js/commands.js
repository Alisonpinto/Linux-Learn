(function () {
  const pageSize = 12;
  const commandGrid = document.getElementById('command-grid');
  const categoryList = document.getElementById('category-list');
  const searchInput = document.getElementById('command-search');
  const resultsHeading = document.getElementById('results-heading');
  const resultsCount = document.getElementById('results-count');
  const pagination = document.getElementById('command-pagination');
  const totalCommands = document.getElementById('total-commands');
  const totalCategories = document.getElementById('total-categories');
  const difficultySummary = document.getElementById('difficulty-summary');

  let commands = [];
  let selectedCategory = 'all';
  let currentPage = 1;

  const setState = (message, isError = false, retry = false) => {
    commandGrid.replaceChildren();
    commandGrid.setAttribute('aria-busy', String(message === 'Loading commands…'));
    const state = document.createElement('p');
    state.className = `command-state${isError ? ' command-state--error' : ''}`;
    state.setAttribute('role', isError ? 'alert' : 'status');
    state.textContent = message;
    commandGrid.append(state);
    categoryList.replaceChildren();
    pagination.replaceChildren();

    if (retry) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Try again';
      button.addEventListener('click', loadCommands);
      state.append(document.createElement('br'), button);
    }
  };

  const getCategories = (items) => [...new Set(items.map((item) => item.category))];

  const makeCategoryButton = (label, value, count) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'category-button';
    button.dataset.category = value;
    button.setAttribute('aria-pressed', String(selectedCategory === value));
    button.append(document.createTextNode(label));

    const countLabel = document.createElement('span');
    countLabel.className = 'category-button__count';
    countLabel.textContent = String(count);
    button.append(countLabel);
    return button;
  };

  const renderCategories = () => {
    const counts = new Map();
    commands.forEach(({ category }) => counts.set(category, (counts.get(category) || 0) + 1));
    categoryList.replaceChildren(
      makeCategoryButton('All Commands', 'all', commands.length),
      ...getCategories(commands).map((category) => makeCategoryButton(category, category, counts.get(category))),
    );
  };

  const makeCommandCard = (command) => {
    const article = document.createElement('article');
    article.className = 'command-card';
    article.setAttribute('aria-labelledby', `command-${command.id}`);

    const header = document.createElement('div');
    header.className = 'command-card__header';
    const title = document.createElement('h3');
    title.id = `command-${command.id}`;
    title.textContent = command.name;
    const difficulty = document.createElement('span');
    const difficultySlug = command.difficulty.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    difficulty.className = `command-card__difficulty command-card__difficulty--${difficultySlug}`;
    difficulty.textContent = command.difficulty;
    header.append(title, difficulty);

    const description = document.createElement('p');
    description.className = 'command-card__description';
    description.textContent = command.description;

    const syntax = document.createElement('p');
    syntax.className = 'command-card__syntax';
    syntax.append(document.createTextNode('Syntax: '));
    const syntaxCode = document.createElement('code');
    syntaxCode.textContent = command.syntax;
    syntax.append(syntaxCode);

    const example = document.createElement('p');
    example.className = 'command-card__example';
    const prompt = document.createElement('span');
    prompt.textContent = '$';
    const exampleCode = document.createElement('code');
    exampleCode.textContent = command.example;
    example.append(prompt, exampleCode);

    article.append(header, description, syntax, example);
    return article;
  };

  const getVisibleCommands = () => {
    const query = searchInput.value.trim().toLowerCase();
    return commands.filter((command) => {
      const matchesCategory = selectedCategory === 'all' || command.category === selectedCategory;
      const searchableText = [
        command.name,
        command.description,
        command.category,
        command.difficulty,
        command.syntax,
        command.example,
      ].join(' ').toLowerCase();
      return matchesCategory && searchableText.includes(query);
    });
  };

  const makePageButton = (label, page, { current = false, disabled = false, ariaLabel = label } = {}) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pagination-button';
    button.textContent = label;
    button.disabled = disabled;
    button.setAttribute('aria-label', ariaLabel);
    if (current) button.setAttribute('aria-current', 'page');
    button.addEventListener('click', () => {
      currentPage = page;
      render();
      document.getElementById('results-heading').scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
    return button;
  };

  const renderPagination = (pageCount) => {
    pagination.replaceChildren();
    if (pageCount === 0) return;

    pagination.append(
      makePageButton('‹', currentPage - 1, {
        disabled: currentPage === 1,
        ariaLabel: 'Previous page',
      }),
    );

    const pages = new Set([1, pageCount]);
    for (let page = Math.max(1, currentPage - 1); page <= Math.min(pageCount, currentPage + 1); page += 1) {
      pages.add(page);
    }
    const pageNumbers = [...pages].sort((a, b) => a - b);
    let previousPage = 0;
    pageNumbers.forEach((page) => {
      if (page - previousPage > 1) {
        const ellipsis = document.createElement('span');
        ellipsis.className = 'pagination-ellipsis';
        ellipsis.setAttribute('aria-hidden', 'true');
        ellipsis.textContent = '…';
        pagination.append(ellipsis);
      }
      pagination.append(makePageButton(String(page), page, {
        current: page === currentPage,
        ariaLabel: `Page ${page}`,
      }));
      previousPage = page;
    });

    pagination.append(
      makePageButton('›', currentPage + 1, {
        disabled: currentPage === pageCount,
        ariaLabel: 'Next page',
      }),
    );
  };

  const render = () => {
    const visibleCommands = getVisibleCommands();
    const pageCount = Math.ceil(visibleCommands.length / pageSize);
    commandGrid.setAttribute('aria-busy', 'false');
    currentPage = Math.min(currentPage, Math.max(pageCount, 1));
    const start = (currentPage - 1) * pageSize;
    const pageCommands = visibleCommands.slice(start, start + pageSize);

    resultsHeading.textContent = selectedCategory === 'all' ? 'All Commands' : selectedCategory;
    resultsCount.textContent = visibleCommands.length
      ? `Showing ${start + 1}–${start + pageCommands.length} of ${visibleCommands.length}`
      : 'Showing 0 commands';

    if (pageCommands.length) {
      commandGrid.replaceChildren(...pageCommands.map(makeCommandCard));
    } else {
      setState('No commands match your search. Try another term or choose a different category.');
    }
    renderPagination(pageCount);
    renderCategories();
  };

  const validateCommands = (value) => {
    if (!Array.isArray(value)) throw new Error('Expected the command data to be a JSON array.');
    value.forEach((command, index) => {
      const requiredFields = ['id', 'name', 'description', 'syntax', 'example', 'category', 'difficulty'];
      const missingField = requiredFields.find((field) => typeof command[field] !== 'string' || !command[field].trim());
      if (missingField) throw new Error(`Command at position ${index + 1} is missing "${missingField}".`);
    });
    return value;
  };

  async function loadCommands() {
    setState('Loading commands…');
    try {
      const response = await fetch('../data/commands.json');
      if (!response.ok) throw new Error(`Command data request failed (${response.status}).`);
      commands = validateCommands(await response.json());

      totalCommands.textContent = String(commands.length);
      totalCategories.textContent = String(getCategories(commands).length);
      const levelOrder = ['Beginner', 'Intermediate', 'Advanced'];
      const levels = [...new Set(commands.map((command) => command.difficulty))];
      const orderedLevels = [
        ...levelOrder.filter((level) => levels.includes(level)),
        ...levels.filter((level) => !levelOrder.includes(level)).sort(),
      ];
      difficultySummary.textContent = orderedLevels.join(' – ') || 'None';
      render();
    } catch (error) {
      console.error('Unable to load Linux commands:', error);
      setState(`Command data could not be loaded: ${error.message}`, true, true);
    }
  }

  categoryList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    selectedCategory = button.dataset.category;
    currentPage = 1;
    render();
  });
  searchInput.addEventListener('input', () => {
    currentPage = 1;
    render();
  });
  document.querySelectorAll('[data-command-search]').forEach((button) => {
    button.addEventListener('click', () => searchInput.focus());
  });
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
  });

  loadCommands();
})();
