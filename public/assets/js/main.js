/**
 * Скрипты сайта.
 *
 * Мобильное меню, переключение услуг, просмотр картинок и отправка форм.
 * Всё содержимое доступно и без JavaScript — скрипт только улучшает работу.
 */

(function () {
  'use strict';

  /* ------------------------------------------------------------------
     Мобильное меню
     ------------------------------------------------------------------ */

  var burger = document.querySelector('[data-menu-toggle]');
  var menu = document.getElementById('mobile-menu');

  if (burger && menu) {
    // Второй экран меню — услуги. Закрытие меню всегда возвращает его
    // на главный список: иначе, открыв меню в следующий раз, посетитель
    // увидит внутренний экран и не поймёт, где остальные разделы.
    var setScreen = function (name) {
      menu.dataset.screen = name;

      // Раскрытым считается только тот пункт, на экран которого ушли.
      // Пунктов с подменю может быть несколько — «Услуги» и «Тарифы».
      menu.querySelectorAll('[data-menu-drill]').forEach(function (link) {
        link.setAttribute('aria-expanded', String(link.dataset.menuDrill === name));
      });
    };

    // Ссылка, которая ведёт на экран с таким именем. Нужна, чтобы вернуть
    // на неё фокус при возврате назад: иначе он всегда уезжал на первую.
    var drillFor = function (name) {
      return menu.querySelector('[data-menu-drill="' + name + '"]');
    };

    var setMenu = function (open) {
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      menu.dataset.open = String(open);
      document.body.dataset.menuOpen = String(open);

      if (!open) {
        setScreen('main');
      }
    };

    // Переход на второй экран.
    //
    // Пункт «Услуги» остаётся обычной ссылкой на /uslugi — без скрипта
    // нажатие просто откроет страницу, и меню не сломается. Здесь
    // переход перехватывается и заменяется сдвигом экрана.
    menu.querySelectorAll('[data-menu-drill]').forEach(function (link) {
      link.setAttribute('aria-expanded', 'false');

      link.addEventListener('click', function (event) {
        event.preventDefault();
        setScreen(link.dataset.menuDrill);

        var back = menu.querySelector('[data-menu-back]');

        // Фокус уезжает вместе с экраном: иначе он остался бы
        // на уехавшей ссылке, и следующий Tab прыгнул бы неизвестно куда.
        if (back) {
          back.focus();
        }
      });
    });

    menu.querySelectorAll('[data-menu-back]').forEach(function (back) {
      back.addEventListener('click', function () {
        var drill = drillFor(menu.dataset.screen);

        setScreen('main');

        if (drill) {
          drill.focus();
        }
      });
    });

    burger.addEventListener('click', function () {
      setMenu(burger.getAttribute('aria-expanded') !== 'true');
    });

    // Переход по ссылке внутри меню закрывает его.
    //
    // Кроме пункта, ведущего на второй экран: он тоже ссылка, но никуда
    // не уводит — меню должно остаться открытым и показать услуги.
    // Без этой проверки нажатие на «Услуги» закрывало меню целиком.
    menu.addEventListener('click', function (event) {
      if (event.target.closest('[data-menu-drill]')) {
        return;
      }

      if (event.target.closest('a')) {
        setMenu(false);
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || menu.dataset.open !== 'true') {
        return;
      }

      // На втором экране Esc сначала возвращает назад и только потом,
      // вторым нажатием, закрывает меню. Закрывать сразу — значит
      // отменить оба шага одним движением, чего человек не просил.
      if (menu.dataset.screen !== 'main') {
        var back = drillFor(menu.dataset.screen);

        setScreen('main');

        if (back) {
          back.focus();
        }

        return;
      }

      setMenu(false);
      burger.focus();
    });

    // При возврате на десктоп меню не должно остаться открытым.
    window.matchMedia('(min-width: 1024px)').addEventListener('change', function (event) {
      if (event.matches) {
        setMenu(false);
      }
    });
  }

  /* ------------------------------------------------------------------
     Выпадающая панель в шапке

     Само раскрытие сделано стилями: :hover для мыши и :focus-within
     для клавиатуры. Скрипт добавляет к этому три вещи, которых CSS
     не умеет.
     ------------------------------------------------------------------ */

  document.querySelectorAll('[data-nav-item]').forEach(function (item) {
    var link = item.querySelector('[aria-expanded]');
    var panel = item.querySelector('[data-submenu]');

    if (!link || !panel) {
      return;
    }

    // 1. Сообщать состояние вслух. Для зрячего раскрытие очевидно,
    //    а скринридер знает о нём только из aria-expanded.
    //
    //    Пока панель закрыта принудительно (см. пункт 2), открытой
    //    её не объявляем: иначе сказанное разойдётся с увиденным.
    var announce = function (open) {
      link.setAttribute('aria-expanded', String(open && item.dataset.closed !== 'true'));
    };

    item.addEventListener('mouseenter', function () {
      delete item.dataset.closed;
      announce(true);
    });

    item.addEventListener('mouseleave', function () {
      delete item.dataset.closed;
      delete panel.dataset.open;
      announce(false);
    });

    item.addEventListener('focusin', function () { announce(true); });

    item.addEventListener('focusout', function (event) {
      if (!item.contains(event.relatedTarget)) {
        delete item.dataset.closed;
        delete panel.dataset.open;
        announce(false);
      }
    });

    // 2. Закрывать по Esc.
    //
    //    Здесь есть тонкость, на которой я сначала споткнулся. Закрыть
    //    панель и вернуть фокус на «Услуги» недостаточно: фокус снова
    //    оказывается внутри пункта, срабатывает :focus-within — и панель
    //    открывается обратно. Со стороны выглядит так, будто Esc не
    //    работает вовсе.
    //
    //    Поэтому на пункте ставится пометка «закрыто принудительно»,
    //    которая перебивает :focus-within. Снимается она сама, когда
    //    курсор или фокус уходят с пункта и возвращаются.
    item.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        item.dataset.closed = 'true';
        delete panel.dataset.open;
        link.setAttribute('aria-expanded', 'false');
        link.focus();
      }
    });

    // 3. Открывать касанием там, где мыши нет.
    //
    //    На планшете и на ноутбуке с сенсорным экраном наведения
    //    не существует, и панель осталась бы недоступной. Первое
    //    касание раскрывает её, второе — переходит на страницу услуг.
    //    На обычном компьютере эта ветка не работает вовсе.
    link.addEventListener('click', function (event) {
      if (window.matchMedia('(hover: hover)').matches) {
        return;
      }

      if (panel.dataset.open !== 'true') {
        event.preventDefault();
        panel.dataset.open = 'true';
        announce(true);
      }
    });
  });

  /* ------------------------------------------------------------------
     Поиск в шапке

     Лупа в разметке — обычная ссылка на /poisk, а строка поиска под
     шапкой спрятана атрибутом hidden. Пока скрипта нет, так всё
     и остаётся: нажатие открывает страницу поиска. Здесь лупа
     становится переключателем этой строки.
     ------------------------------------------------------------------ */

  var searchBar = document.getElementById('site-search-bar');
  var searchToggle = document.querySelector('[data-search-toggle]');

  if (searchBar && searchToggle) {
    initHeaderSearch(searchBar, searchToggle);
  }

  function initHeaderSearch(bar, toggle) {
    var input = bar.querySelector('[data-search-input]');
    var closeButton = bar.querySelector('[data-search-close]');

    // Признаки проставляем отсюда, а не в разметке: без скрипта они
    // обещали бы программе чтения с экрана поведение, которого нет.
    toggle.setAttribute('aria-controls', bar.id);
    toggle.setAttribute('aria-expanded', 'false');

    var open = function () {
      bar.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');

      if (input) {
        input.focus();
      }
    };

    var shut = function (giveFocus) {
      bar.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');

      if (giveFocus) {
        toggle.focus();
      }
    };

    toggle.addEventListener('click', function (event) {
      event.preventDefault();

      if (bar.hidden) {
        open();
      } else {
        shut(false);
      }
    });

    if (closeButton) {
      closeButton.addEventListener('click', function () {
        shut(true);
      });
    }

    // Esc закрывает строку. Если открыт список подсказок, первое нажатие
    // должно закрыть его, а не всю строку. Обработчик подсказок висит
    // на самом поле и сработает позже этого — поэтому здесь перехват
    // идёт на спуске события и видно состояние списка до него.
    bar.addEventListener('keydown', function (event) {
      var drop = bar.querySelector('[data-search-drop]');

      if (event.key === 'Escape' && (!drop || drop.hidden)) {
        shut(true);
      }
    }, true);

    // Нажатие мимо строки закрывает её: открытая поверх содержимого,
    // она иначе остаётся висеть до перезагрузки страницы.
    document.addEventListener('click', function (event) {
      if (!bar.hidden && !bar.contains(event.target) && !toggle.contains(event.target)) {
        shut(false);
      }
    });
  }

  /* ------------------------------------------------------------------
     Подсказки поиска при наборе

     Одни и те же на весь сайт: строка в шапке, строка на странице
     поиска и строка в разделе «Статьи» отличаются только адресом,
     по которому спрашивают подсказки — он лежит в data-search-url.

     Всё это надстройка: без скрипта каждая строка остаётся обычной
     формой и ищет по нажатию кнопки.
     ------------------------------------------------------------------ */

  document.querySelectorAll('[data-search]').forEach(initSearch);

  function initSearch(form) {
    var input = form.querySelector('[data-search-input]');
    var drop = form.querySelector('[data-search-drop]');
    var url = form.dataset.searchUrl;

    if (!input || !drop || !url) {
      return;
    }

    var timer = null;
    var lastQuery = '';
    var items = [];
    var current = -1;

    var close = function () {
      drop.hidden = true;
      drop.textContent = '';
      input.setAttribute('aria-expanded', 'false');
      items = [];
      current = -1;
    };

    var setCurrent = function (index) {
      if (items.length === 0) {
        return;
      }

      // Переход за край списка возвращает к другому его концу —
      // так стрелками можно ходить по кругу, не глядя на границы.
      current = (index + items.length) % items.length;

      items.forEach(function (item, i) {
        item.classList.toggle('is-current', i === current);
      });

      items[current].scrollIntoView({ block: 'nearest' });
    };

    var render = function (data) {
      drop.textContent = '';
      items = [];
      current = -1;

      if (data.items.length === 0) {
        var empty = document.createElement('p');
        empty.className = 'asearch__empty';
        empty.textContent = form.dataset.empty || 'Ничего не нашлось.';
        drop.appendChild(empty);
        drop.hidden = false;
        input.setAttribute('aria-expanded', 'true');
        return;
      }

      // Слова для подсветки берём у сервера, если он их прислал:
      // поиск по сайту отбрасывает окончания, и при «воронка» подсветить
      // нужно «воронки». Поиск по статьям такого поля не отдаёт —
      // там подсвечивается набранное.
      var words = data.words || data.q.split(/\s+/).filter(function (word) {
        return word.length >= 2;
      });

      data.items.forEach(function (row) {
        var link = document.createElement('a');
        var title = document.createElement('span');
        var text = document.createElement('span');
        var category = document.createElement('span');

        link.className = 'asearch__item';
        link.href = row.href;
        link.setAttribute('role', 'option');

        title.className = 'asearch__item-title';
        title.appendChild(highlight(row.title, words));

        text.className = 'asearch__item-text';
        text.appendChild(highlight(row.excerpt, words));

        category.className = 'asearch__item-cat';
        category.textContent = row.category;

        link.appendChild(title);

        if (row.excerpt) {
          link.appendChild(text);
        }

        link.appendChild(category);
        drop.appendChild(link);
        items.push(link);
      });

      drop.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    };

    var request = function () {
      var query = input.value.trim();

      if (query.length < 2) {
        close();
        return;
      }

      if (query === lastQuery) {
        return;
      }

      lastQuery = query;

      fetch(url + '?q=' + encodeURIComponent(query), {
        headers: { 'X-Requested-With': 'fetch' }
      })
        .then(function (response) {
          return response.json();
        })
        .then(function (data) {
          // Пока шёл запрос, в поле могли дописать ещё букв —
          // тогда этот ответ уже не про то, что набрано сейчас.
          if (input.value.trim() === data.q) {
            render(data);
          }
        })
        .catch(close);
    };

    input.addEventListener('input', function () {
      window.clearTimeout(timer);
      // Запрос не на каждую букву: при быстром наборе это десяток
      // обращений к серверу вместо одного.
      timer = window.setTimeout(request, 200);
    });

    input.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        close();
        return;
      }

      if (drop.hidden || items.length === 0) {
        return;
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setCurrent(current + 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setCurrent(current - 1);
      } else if (event.key === 'Enter' && current >= 0) {
        event.preventDefault();
        items[current].click();
      }
    });

    // Клик мимо подсказок закрывает список, но не мешает перейти
    // по самой подсказке.
    document.addEventListener('click', function (event) {
      if (!form.contains(event.target)) {
        close();
      }
    });

    input.addEventListener('focus', function () {
      if (input.value.trim().length >= 2) {
        lastQuery = '';
        request();
      }
    });
  }

  /**
   * Текст с выделенными совпадениями.
   * Собирается узлами, а не строкой разметки: в заголовке страницы
   * могут быть любые символы, и превращать их в HTML незачем.
   */
  function highlight(text, words) {
    var fragment = document.createDocumentFragment();

    if (!text) {
      return fragment;
    }

    if (words.length === 0) {
      fragment.appendChild(document.createTextNode(text));
      return fragment;
    }

    var pattern = words
      .map(function (word) {
        return word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      })
      .join('|');

    var parts = text.split(new RegExp('(' + pattern + ')', 'gi'));

    parts.forEach(function (part, index) {
      if (!part) {
        return;
      }

      // Части с нечётным номером — это то, что попало в скобки шаблона,
      // то есть сами совпадения.
      if (index % 2 === 1) {
        var mark = document.createElement('b');
        mark.textContent = part;
        fragment.appendChild(mark);
      } else {
        fragment.appendChild(document.createTextNode(part));
      }
    });

    return fragment;
  }

  /* ------------------------------------------------------------------
     Плавное раскрытие вопросов

     Сам <details> открывается рывком: пока он закрыт, высоты у него нет
     и анимировать нечего. Поэтому переход берём на себя — отменяем
     нажатие, ставим высоту обёртки вручную и отдаём её CSS.

     Высота считается каждый раз заново, а не запоминается: ответ может
     занять другое число строк после поворота телефона или смены размера
     шрифта.
     ------------------------------------------------------------------ */

  document.querySelectorAll('.faq__item').forEach(function (item) {
    var head = item.querySelector('.faq__head');
    var wrap = item.querySelector('.faq__wrap');

    if (!head || !wrap) {
      return;
    }

    var busy = false;

    /*
     * Досмотреть переход до конца и прибраться.
     *
     * Ждём двумя способами сразу, и срабатывает тот, что успеет первым.
     * Событие «переход закончился» приходит не всегда: его нет, когда
     * в системе выключены анимации, — а без него вопрос остался бы
     * навсегда закрытым для повторного нажатия и не закрывался бы вовсе.
     */
    var after = function (action) {
      var done = function () {
        wrap.removeEventListener('transitionend', done);
        clearTimeout(timer);

        // Высоту снимаем: дальше пусть считается сама, по содержимому.
        wrap.style.height = '';
        busy = false;
        action();
      };

      var timer = setTimeout(done, 400);

      wrap.addEventListener('transitionend', done);
    };

    head.addEventListener('click', function (event) {
      // Браузер открыл бы и закрыл блок мгновенно — делаем это сами.
      event.preventDefault();

      // Быстрые повторные нажатия во время перехода пропускаем, иначе
      // высота застревает на промежуточном значении.
      if (busy) {
        return;
      }

      busy = true;

      if (item.open) {
        // Закрываем: от нынешней высоты к нулю, и только потом сам блок.
        wrap.style.height = wrap.scrollHeight + 'px';

        requestAnimationFrame(function () {
          wrap.style.height = '0px';
        });

        after(function () {
          item.open = false;
        });

        return;
      }

      // Открываем: сначала показываем содержимое, потом тянем высоту
      // от нуля до настоящей.
      item.open = true;
      wrap.style.height = '0px';

      requestAnimationFrame(function () {
        wrap.style.height = wrap.scrollHeight + 'px';
      });

      after(function () {});
    });
  });

  /* ------------------------------------------------------------------
     Кнопка «Наверх»
     ------------------------------------------------------------------ */

  var toTop = document.querySelector('[data-to-top]');

  if (toTop) {
    var shown = false;

    var updateToTop = function () {
      // Порог — один экран: кнопка появляется, когда первый экран
      // прокручен и вернуться к меню одним движением уже нельзя.
      var visible = window.pageYOffset > window.innerHeight;

      // Класс трогаем только при смене состояния: обработчик прокрутки
      // вызывается десятки раз в секунду.
      if (visible !== shown) {
        shown = visible;
        toTop.classList.toggle('is-on', visible);
      }
    };

    updateToTop();
    window.addEventListener('scroll', updateToTop, { passive: true });
    window.addEventListener('resize', updateToTop);
  }

  /* ------------------------------------------------------------------
     Услуги: вкладки на десктопе, аккордеон на мобильном.
     Разметка одна, различается только раскладка в CSS.
     ------------------------------------------------------------------ */

  document.querySelectorAll('[data-tabs]').forEach(function (group) {
    var tabs = Array.prototype.slice.call(group.querySelectorAll('[data-tab]'));
    var panels = Array.prototype.slice.call(group.querySelectorAll('[data-panel]'));

    var activate = function (index) {
      tabs.forEach(function (tab, i) {
        tab.setAttribute('aria-expanded', String(i === index));
        panels[i].hidden = i !== index;
      });
    };

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        activate(index);
      });

      // Стрелки переключают пункты — привычное поведение для вкладок.
      tab.addEventListener('keydown', function (event) {
        var step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1
          : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0;

        if (step === 0) {
          return;
        }

        event.preventDefault();

        var next = (index + step + tabs.length) % tabs.length;
        activate(next);
        tabs[next].focus();
      });
    });
  });

  /* ------------------------------------------------------------------
     Просмотр картинки во весь экран

     Ссылка на картинку с атрибутом data-zoom открывается не переходом
     на другой адрес, а поверх страницы. Клик по картинке увеличивает её
     до настоящего размера, повторный клик возвращает обратно.

     Так же открываются картинки внутри области data-zoom-area — это текст
     статьи. Там картинки вставлены автором обычными тегами, без ссылок,
     и оборачивать каждую в ссылку значило бы менять текст статьи.

     Если браузер не умеет модальные окна, обработчик не ставится
     и ссылка работает как обычная — картинка откроется этой же вкладкой.
     ------------------------------------------------------------------ */

  var zoomLinks = document.querySelectorAll('[data-zoom]');
  var zoomArea = document.querySelector('[data-zoom-area]');

  if ((zoomLinks.length || zoomArea) && typeof HTMLDialogElement !== 'undefined'
      && HTMLDialogElement.prototype.showModal) {
    var viewer = document.createElement('dialog');
    viewer.className = 'viewer';
    viewer.innerHTML =
      '<div class="viewer__bar">' +
        '<span>' +
          '<span class="viewer__title" data-viewer-title></span> ' +
          '<span class="viewer__hint">нажмите на картинку, чтобы увеличить</span>' +
        '</span>' +
        '<button class="viewer__close" type="button" aria-label="Закрыть">&times;</button>' +
      '</div>' +
      '<div class="viewer__scroll" data-viewer-scroll>' +
        '<img class="viewer__img" alt="" data-viewer-img>' +
      '</div>';

    document.body.appendChild(viewer);

    var viewerScroll = viewer.querySelector('[data-viewer-scroll]');
    var viewerImg = viewer.querySelector('[data-viewer-img]');
    var viewerTitle = viewer.querySelector('[data-viewer-title]');

    /* Плавное превращение одного размера в другой.

       Сам размер картинки меняется мгновенно, и это намеренно: картинка
       остаётся чёткой, потому что показывает настоящие пиксели, а не
       растянутые. Но мгновенный скачок режет глаз, поэтому поверх
       проигрывается короткое превращение из прежнего размера в новый.

       Двигается только преобразование, без пересчёта раскладки, — поэтому
       идёт плавно и на телефоне. К последнему кадру преобразование
       снимается, и картинка снова показывает настоящие пиксели.

       Если в системе выключены анимации, ничего не проигрывается: там
       человек просил не двигать лишнего. Правило в стилях сюда не
       достаёт — оно про CSS-переходы, а это отдельная анимация. */
    var motionOk = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var growFrom = function (before, point) {
      if (!motionOk || typeof viewerImg.animate !== 'function') {
        return;
      }

      var after = viewerImg.getBoundingClientRect();

      if (!before.width || !after.width) {
        return;
      }

      // Растём от точки, по которой нажали: она остаётся на месте,
      // и картинка не уезжает из-под пальца. При уменьшении такой точки
      // нет — сжимаем к середине.
      viewerImg.style.transformOrigin = point
        ? Math.round(point.x * 100) + '% ' + Math.round(point.y * 100) + '%'
        : '50% 50%';

      viewerImg.animate(
        [{ transform: 'scale(' + (before.width / after.width) + ')' },
          { transform: 'none' }],
        { duration: 260, easing: 'cubic-bezier(0.2, 0, 0.2, 1)' }
      );
    };

    /* Есть ли смысл увеличивать.

       Если картинка и так помещается на экран целиком, увеличивать нечего:
       растягивать её сверх настоящего размера — только мылить. Раньше
       в таком случае курсор всё равно обещал увеличение, а нажатие
       не делало ничего. */
    var updateZoomable = function () {
      viewer.dataset.zoomable = String(
        viewerImg.naturalWidth > viewerImg.clientWidth + 1
        || viewerImg.naturalHeight > viewerImg.clientHeight + 1
      );
    };

    viewerImg.addEventListener('load', updateZoomable);
    // При смене размера окна картинка может как перестать помещаться,
    // так и наоборот.
    window.addEventListener('resize', updateZoomable);

    var setZoom = function (on, point) {
      // Размер до переключения — от него и поедет превращение.
      var before = viewerImg.getBoundingClientRect();

      viewer.dataset.zoomed = String(on);

      if (on) {
        // Прокручиваем к той точке, по которой человек кликнул, —
        // иначе после увеличения он оказывается в левом верхнем углу.
        var x = point ? point.x : 0.5;
        var y = point ? point.y : 0.5;

        viewerScroll.scrollLeft = viewerImg.offsetWidth * x - viewerScroll.clientWidth / 2;
        viewerScroll.scrollTop = viewerImg.offsetHeight * y - viewerScroll.clientHeight / 2;
      }

      growFrom(before, on ? point : null);
    };

    var closeViewer = function () {
      viewer.close();
    };

    var openViewer = function (src, title) {
      viewerImg.src = src;
      viewerImg.alt = title;
      viewerTitle.textContent = title;

      setZoom(false);
      viewer.showModal();
      document.body.dataset.viewerOpen = 'true';

      // Помещается ли картинка, считаем при её загрузке. Но если она
      // уже в памяти браузера, события загрузки не будет — тогда
      // считаем прямо сейчас, окно к этому моменту открыто и размеры
      // известны.
      if (viewerImg.complete) {
        updateZoomable();
      }
    };

    zoomLinks.forEach(function (link) {
      link.addEventListener('click', function (event) {
        event.preventDefault();
        openViewer(link.href, link.dataset.zoom || '');
      });
    });

    if (zoomArea) {
      // Картинки текста статьи. Обработчик один на всю область: сколько
      // их в статье и какие — заранее неизвестно.
      zoomArea.querySelectorAll('img').forEach(function (image) {
        // С клавиатуры картинка тоже должна открываться, а обычный <img>
        // фокус не принимает.
        image.tabIndex = 0;
        image.title = 'Нажмите, чтобы увеличить';
      });

      zoomArea.addEventListener('click', function (event) {
        var image = event.target.closest('img');

        // Картинка внутри ссылки ведёт по этой ссылке — так задумал автор.
        if (!image || image.closest('a')) {
          return;
        }

        openViewer(image.currentSrc || image.src, image.alt || '');
      });

      zoomArea.addEventListener('keydown', function (event) {
        var image = event.target.closest('img');

        if (!image || image.closest('a') || (event.key !== 'Enter' && event.key !== ' ')) {
          return;
        }

        event.preventDefault();
        openViewer(image.currentSrc || image.src, image.alt || '');
      });
    }

    viewerImg.addEventListener('click', function (event) {
      // Увеличивать нечего — нажатие ничего не значит.
      if (viewer.dataset.zoomable !== 'true') {
        return;
      }

      if (viewer.dataset.zoomed === 'true') {
        setZoom(false);
        return;
      }

      var box = viewerImg.getBoundingClientRect();

      setZoom(true, {
        x: (event.clientX - box.left) / box.width,
        y: (event.clientY - box.top) / box.height
      });
    });

    /* Два пальца внутри окна.

       Масштабировать страницу браузеру здесь запрещено (touch-action
       в стилях), иначе после закрытия окна сайт остался бы увеличенным.
       Но привычный жест должен работать, поэтому разводим и сводим
       пальцы — увеличивается и уменьшается сама картинка. */
    var fingersApart = function (touches) {
      var dx = touches[0].clientX - touches[1].clientX;
      var dy = touches[0].clientY - touches[1].clientY;

      return Math.sqrt(dx * dx + dy * dy);
    };

    var pinchFrom = 0;

    viewer.addEventListener('touchstart', function (event) {
      pinchFrom = event.touches.length === 2 ? fingersApart(event.touches) : 0;
    }, { passive: true });

    viewer.addEventListener('touchmove', function (event) {
      if (event.touches.length !== 2 || !pinchFrom
          || viewer.dataset.zoomable !== 'true') {
        return;
      }

      var now = fingersApart(event.touches);

      // Заметный порог: иначе дрожание пальцев переключало бы картинку
      // туда-сюда. Сработав один раз, ждём нового касания — pinchFrom = 0.
      if (now > pinchFrom * 1.3) {
        var box = viewerImg.getBoundingClientRect();
        var midX = (event.touches[0].clientX + event.touches[1].clientX) / 2;
        var midY = (event.touches[0].clientY + event.touches[1].clientY) / 2;

        setZoom(true, {
          x: (midX - box.left) / box.width,
          y: (midY - box.top) / box.height
        });
        pinchFrom = 0;
      } else if (now < pinchFrom * 0.75) {
        setZoom(false);
        pinchFrom = 0;
      }
    }, { passive: true });

    viewer.querySelector('.viewer__close').addEventListener('click', closeViewer);

    // Клик мимо картинки закрывает просмотр.
    viewerScroll.addEventListener('click', function (event) {
      if (event.target === viewerScroll) {
        closeViewer();
      }
    });

    // Событие close срабатывает и на кнопке, и на клавише Escape,
    // поэтому снимаем блокировку прокрутки страницы в одном месте.
    viewer.addEventListener('close', function () {
      document.body.dataset.viewerOpen = 'false';
      viewerImg.removeAttribute('src');
    });
  }

  /* ------------------------------------------------------------------
     Форма заявки
     ------------------------------------------------------------------ */

  // На странице статьи форм две — комментарий и заявка. Поэтому каждая
  // настраивается отдельно: раньше скрипт брал только первую на странице,
  // и вторая отправлялась перезагрузкой.
  document.querySelectorAll('[data-form]').forEach(initForm);

  function initForm(form) {
    // В разметке у полей стоят required, и без скрипта форму проверяет сам
    // браузер — так согласие на обработку данных нельзя обойти, даже если
    // скрипт не загрузился. Когда скрипт работает, встроенную проверку
    // выключаем: ошибки показываются в оформлении сайта, ответом сервера.
    form.noValidate = true;

    var button = form.querySelector('[data-submit]');
    var label = form.querySelector('[data-submit-label]');
    var labelText = label ? label.textContent : '';

    var status = form.querySelector('[data-form-status]');

    var showErrors = function (errors) {
      // Общая ошибка формы: устаревшая сессия или сбой сохранения на сервере.
      // Без этого при отправке через fetch человек не увидел бы ничего.
      if (status) {
        status.textContent = errors._form || '';
        status.hidden = !errors._form;
      }

      form.querySelectorAll('[data-error-for]').forEach(function (node) {
        var field = node.dataset.errorFor;
        var input = form.elements[field];

        node.textContent = errors[field] || '';

        if (input) {
          if (errors[field]) {
            input.setAttribute('aria-invalid', 'true');
          } else {
            input.removeAttribute('aria-invalid');
          }
        }
      });

      // Фокус на первое поле с ошибкой — не приходится искать её глазами.
      var first = form.querySelector('[aria-invalid="true"]');

      if (first) {
        first.focus({ preventScroll: false });
      } else if (status && !status.hidden) {
        // Общая ошибка ни к какому полю не относится — подводим к ней сами,
        // иначе она может оказаться выше видимой части страницы.
        status.scrollIntoView({ block: 'center' });
      }
    };

    var setLoading = function (loading) {
      if (!button) {
        return;
      }

      button.setAttribute('aria-busy', String(loading));

      if (label) {
        label.textContent = loading ? 'Отправляем…' : labelText;
      }
    };

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      showErrors({});
      setLoading(true);

      // Чистим ловушку для ботов перед отправкой: если автозаполнение
      // браузера всё-таки добралось до неё, заявка живого человека
      // не должна из-за этого попасть под подозрение.
      var trap = form.querySelector('[data-trap]');

      if (trap) {
        trap.value = '';
      }

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { 'X-Requested-With': 'fetch' }
      })
        .then(function (response) {
          return response.json().then(function (data) {
            return { ok: response.ok, data: data };
          });
        })
        .then(function (result) {
          if (result.ok && result.data.status === 'success') {
            replaceWithSuccess();
            return;
          }

          setLoading(false);

          var errors = result.data.errors || {};

          // Сервер может ответить ошибкой без подробностей — например,
          // если отказала база. Без этой строки форма молча ничего
          // не делала бы, и человек решил бы, что кнопка сломана.
          if (Object.keys(errors).length === 0) {
            errors._form = 'Отправить не удалось из-за ошибки на сервере. '
              + 'Попробуйте ещё раз или напишите нам.';
          }

          showErrors(errors);
        })
        .catch(function () {
          // Сеть недоступна — отправляем формой, чтобы заявка не потерялась.
          setLoading(false);
          form.submit();
        });
    });

    // Текст ответа приходит из разметки формы: у заявки и у комментария
    // он разный, а держать его в скрипте значит хранить одни и те же
    // слова в двух местах.
    function replaceWithSuccess() {
      var success = document.createElement('div');
      var title = document.createElement('h3');
      var text = document.createElement('p');

      success.className = 'form__success';
      success.setAttribute('role', 'status');

      title.textContent = form.dataset.successTitle || 'Отправлено';
      text.textContent = form.dataset.successText || '';

      success.appendChild(title);
      success.appendChild(text);

      form.replaceWith(success);
    }
  }
  /* ------------------------------------------------------------------
     Калькулятор стоимости лицензии
     ------------------------------------------------------------------ */

  // Блок осмыслен и без скрипта: сервер посчитал его по значениям
  // по умолчанию. Здесь цифры просто начинают меняться на лету.
  document.querySelectorAll('[data-calc]').forEach(function (calc) {
    var rates;

    try {
      rates = JSON.parse(calc.dataset.calcRates);
    } catch (error) {
      return;
    }

    var usersInput = calc.querySelector('[data-calc-users]');
    var planInput = calc.querySelector('[data-calc-plan]');
    var termInput = calc.querySelector('[data-calc-term]');

    var totalOut = calc.querySelector('[data-calc-total]');
    var rateOut = calc.querySelector('[data-calc-rate]');
    var countOut = calc.querySelector('[data-calc-count]');
    var monthsOut = calc.querySelector('[data-calc-months]');

    if (!usersInput || !planInput || !termInput || !totalOut) {
      return;
    }

    // Пробел здесь неразрывный — тот же, что ставит сервер: иначе сумма
    // переносится по разрядам, а знак рубля уезжает на другую строку.
    var money = function (value) {
      return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0\u20bd';
    };

    var update = function () {
      var users = Math.round(Number(usersInput.value));
      var min = Number(usersInput.min) || 1;
      var max = Number(usersInput.max) || 500;

      // Чужие значения в поле бывают всякие: пустое, ноль, буквы,
      // тысяча пользователей. Считаем по тому, что поле вообще
      // допускает, а само поле не трогаем, пока человек печатает.
      if (!isFinite(users) || users < min) {
        users = min;
      }

      if (users > max) {
        users = max;
      }

      var term = Number(termInput.value);
      var plan = rates[Number(planInput.value)];
      var rate = plan ? plan[term] : null;

      if (!rate) {
        return;
      }

      totalOut.textContent = money(rate * users * term);

      if (rateOut) {
        rateOut.textContent = money(rate);
      }

      if (countOut) {
        countOut.textContent = String(users);
      }

      if (monthsOut) {
        monthsOut.textContent = termInput.options[termInput.selectedIndex].text.trim();
      }
    };

    [usersInput, planInput, termInput].forEach(function (field) {
      field.addEventListener('input', update);
      field.addEventListener('change', update);
    });
  });

  /* ------------------------------------------------------------------
     Калькулятор бюджета CRM
     ------------------------------------------------------------------ */

  // Отличие от калькулятора лицензии: здесь складывается весь бюджет —
  // лицензия, разовые работы, подписки и сопровождение. Правил всего
  // четыре, и они те же, что посчитал сервер в разметке.
  document.querySelectorAll('[data-budget]').forEach(function (block) {
    var field = function (name) {
      return block.querySelector('[data-budget-' + name + ']');
    };

    var users = field('users');
    var model = field('model');
    var price = field('price');
    var term = field('term');
    var setup = field('setup');
    var extra = field('extra');
    var services = field('services');
    var support = field('support');

    var totalOut = field('total');
    var licenseOut = field('license');
    var onceOut = field('once');
    var monthlyOut = field('monthly');
    var nextOut = field('next');

    if (!users || !model || !price || !term || !totalOut) {
      return;
    }

    // Тот же неразрывный пробел, что ставит сервер: иначе сумма
    // переносится по разрядам, а знак рубля уезжает на другую строку.
    var money = function (value) {
      return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
    };

    // Поля бывают пустыми, отрицательными и с буквами — пока человек
    // печатает, это нормально. Берём то, что поле вообще допускает,
    // и само поле не трогаем.
    var num = function (input) {
      if (!input) {
        return 0;
      }

      var value = Number(input.value);
      var min = Number(input.min) || 0;
      var max = Number(input.max);

      if (!isFinite(value) || value < min) {
        value = min;
      }

      if (max && value > max) {
        value = max;
      }

      return value;
    };

    var update = function () {
      var months = num(term) || 1;
      var perMonth = model.value === 'team' ? num(price) : num(price) * num(users);

      var license = perMonth * months;
      var once = num(setup) + num(extra);
      var monthly = (num(services) + num(support)) * months;

      totalOut.textContent = money(license + once + monthly);

      if (licenseOut) {
        licenseOut.textContent = money(license);
      }

      if (onceOut) {
        onceOut.textContent = money(once);
      }

      if (monthlyOut) {
        monthlyOut.textContent = money(monthly);
      }

      if (nextOut) {
        nextOut.textContent = money(license + monthly);
      }
    };

    [users, model, price, term, setup, extra, services, support].forEach(function (input) {
      if (!input) {
        return;
      }

      input.addEventListener('input', update);
      input.addEventListener('change', update);
    });
  });
})();

/* Кнопка в карточке лицензии подставляет её название в заявку.

   Без скрипта кнопка — обычная ссылка на форму: человек доезжает
   до неё и пишет сам. Со скриптом поле «Задача» заполняется за него,
   и нам не приходится переспрашивать, какую именно редакцию он имел
   в виду. Уже написанное не затираем: если человек что-то успел
   набрать, его текст важнее нашей подстановки. */
(function () {
  'use strict';

  var buttons = document.querySelectorAll('[data-licenziya]');

  if (!buttons.length) {
    return;
  }

  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      var field = document.getElementById('f-message');

      if (field && field.value.trim() === '') {
        field.value = button.getAttribute('data-licenziya');
      }
    });
  });
})();

/* Выбор ступени тарифа Энтерпрайз пересчитывает цену в карточке.

   Цены ступеней уже готовыми строками лежат в самих пунктах списка
   (data-month и data-year): считать здесь нечего, и ошибиться
   в округлении или в формате негде. Без скрипта список остаётся
   списком, в котором рядом с каждой ступенью написана её цена,
   а полная сетка всё равно стоит таблицей ниже по странице. */
(function () {
  'use strict';

  var select = document.querySelector('[data-tarif-scale]');

  if (!select) {
    return;
  }

  var card = select.closest('.tarif');

  if (!card) {
    return;
  }

  var sum  = card.querySelector('[data-tarif-sum]');
  var year = card.querySelector('[data-tarif-year]');

  select.addEventListener('change', function () {
    var step = select.options[select.selectedIndex];

    if (!step) {
      return;
    }

    if (sum) {
      sum.textContent = step.getAttribute('data-month');
    }

    if (year) {
      year.textContent = step.getAttribute('data-year');
    }
  });
})();

/* Согласие на cookies и загрузка счётчиков.

   Пока посетитель не нажал «Принять», код счётчика лежит в <template>
   в конце страницы: браузер его разбирает, но не выполняет и ничего
   по нему не загружает. Ни одного обращения к серверам статистики
   до согласия не происходит.

   Отказ и закрытая вкладка без ответа дают один и тот же результат —
   счётчик не загружается. Разница только в том, что после отказа
   баннер больше не показывается.

   Решение хранится в localStorage. Это служебная запись самого сайта,
   к аналитике она отношения не имеет и согласия не требует. Если
   хранилище недоступно (приватный режим, запрет на сайт), баннер
   просто появится снова при следующем заходе: молчание трактуется
   как отказ, и ничего лишнего не загрузится. */
(function () {
  'use strict';

  var KEY = 'cookie-consent';

  var banner = document.querySelector('[data-cookie]');
  var slot   = document.querySelector('[data-counters]');

  if (!banner) {
    return;
  }

  function remembered() {
    try {
      return localStorage.getItem(KEY);
    } catch (error) {
      return null;
    }
  }

  function remember(value) {
    try {
      localStorage.setItem(KEY, value);
    } catch (error) {
      // Хранилище недоступно — спросим в следующий раз.
    }
  }

  /* Переносит код счётчиков из <template> в документ.

     Скрипты, попавшие на страницу клонированием, браузер не выполняет:
     их приходится пересоздавать поэлементно. Поэтому код счётчика
     вставляется в counters.php как есть, без обёрток — вложенный
     в <div> скрипт сюда не попадёт. */
  function startCounters() {
    if (!slot || slot.dataset.started) {
      return;
    }

    slot.dataset.started = '1';

    var nodes = Array.prototype.slice.call(slot.content.cloneNode(true).childNodes);

    nodes.forEach(function (node) {
      if (node.nodeName !== 'SCRIPT') {
        document.body.appendChild(node);
        return;
      }

      var copy = document.createElement('script');

      Array.prototype.forEach.call(node.attributes, function (attribute) {
        copy.setAttribute(attribute.name, attribute.value);
      });

      copy.text = node.text;
      document.body.appendChild(copy);
    });
  }

  /* Удаляет cookie счётчика. Нужно при отказе: человек мог согласиться
     раньше, а теперь передумал — оставлять его метки нечестно.
     Собранное ранее на стороне самого сервиса статистики этим,
     разумеется, не удаляется. */
  function dropCounterCookies() {
    document.cookie.split(';').forEach(function (pair) {
      var name = pair.split('=')[0].trim();

      if (name.indexOf('_ym') !== 0) {
        return;
      }

      document.cookie = name + '=; Max-Age=0; path=/';
      document.cookie = name + '=; Max-Age=0; path=/; domain=.' + location.hostname;
    });
  }

  function show() {
    banner.hidden = false;
    document.body.setAttribute('data-cookie-open', 'true');

    // Два кадра: иначе браузер применит конечное состояние сразу
    // и полоса появится без движения.
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        banner.classList.add('is-on');
      });
    });
  }

  function hide() {
    banner.classList.remove('is-on');
    document.body.removeAttribute('data-cookie-open');

    setTimeout(function () {
      banner.hidden = true;
    }, 250);
  }

  var decision = remembered();

  if (decision === 'yes') {
    startCounters();
  } else if (decision !== 'no') {
    show();
  }

  var accept = banner.querySelector('[data-cookie-accept]');
  var deny   = banner.querySelector('[data-cookie-deny]');

  if (accept) {
    accept.addEventListener('click', function () {
      remember('yes');
      hide();
      startCounters();
    });
  }

  if (deny) {
    deny.addEventListener('click', function () {
      remember('no');
      dropCounterCookies();
      hide();
    });
  }

  /* Ссылка в подвале: вернуться к выбору и, если нужно, отозвать
     согласие. Без скрипта она бесполезна, поэтому и показывается
     скриптом. */
  document.querySelectorAll('[data-cookie-open-settings]').forEach(function (link) {
    link.hidden = false;

    link.addEventListener('click', function () {
      show();
    });
  });
})();
