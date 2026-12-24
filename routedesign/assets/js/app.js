/* Route Design — v5: 목록 필터(분류·상세 필터·검색) + 공유하기 (no server, no framework) */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  /* ---- portfolio list filters ---- */
  var listRoot = document.querySelector('[data-portfolio]');
  if (!listRoot) return;

  var cards = Array.prototype.slice.call(listRoot.querySelectorAll('[data-case]'));
  var countEl = listRoot.querySelector('[data-count]');
  var emptyEl = listRoot.querySelector('[data-empty]');
  var searchEl = listRoot.querySelector('[data-search]');
  var resetEl = listRoot.querySelector('[data-reset]');
  var moreBtn = listRoot.querySelector('[data-filter-toggle]');
  var subPanel = listRoot.querySelector('#pf-detail');
  var moreLabel = moreBtn ? moreBtn.querySelector('.f-more-label') : null;
  var moreSign = moreBtn ? moreBtn.querySelector('.f-more-sign') : null;

  var state = { cat: '전체', work: '전체', tag: '전체', pyeong: '전체', region: '전체', q: '' };
  var DETAIL_KEYS = ['work', 'tag', 'pyeong', 'region'];

  function setPanel(open) {
    if (!moreBtn || !subPanel) return;
    moreBtn.setAttribute('aria-expanded', String(open));
    subPanel.hidden = !open;
    if (moreSign) moreSign.textContent = open ? '−' : '+';
  }

  function readParams() {
    var p = new URLSearchParams(window.location.search);
    var hasDetail = false;
    ['cat', 'work', 'tag', 'pyeong', 'region', 'q'].forEach(function (k) {
      var v = p.get(k);
      if (v) {
        state[k] = v;
        if (v !== '전체' && (DETAIL_KEYS.indexOf(k) !== -1 || k === 'q')) hasDetail = true;
      }
    });
    if (hasDetail) setPanel(true);
  }

  function syncButtons() {
    listRoot.querySelectorAll('[data-group]').forEach(function (b) {
      var g = b.getAttribute('data-group');
      b.setAttribute('aria-pressed', String(state[g] === b.getAttribute('data-value')));
    });
    if (searchEl && searchEl.value !== state.q) searchEl.value = state.q;
    if (moreLabel) {
      var n = 0;
      DETAIL_KEYS.forEach(function (k) { if (state[k] && state[k] !== '전체') n++; });
      moreLabel.textContent = n ? '상세 필터 (' + n + ')' : '상세 필터';
      moreBtn.classList.toggle('has-active', n > 0);
    }
  }

  function writeParams() {
    try {
      var p = new URLSearchParams();
      Object.keys(state).forEach(function (k) {
        if (state[k] && state[k] !== '전체' && state[k] !== '') p.set(k, state[k]);
      });
      var qs = p.toString();
      var url = window.location.pathname + (qs ? '?' + qs : '');
      window.history.replaceState(null, '', url);
    } catch (e) { /* file:// may block history updates — filtering still works */ }
  }

  function apply() {
    var shown = 0;
    var q = state.q.trim().toLowerCase();
    cards.forEach(function (c) {
      var ok = true;
      if (state.cat !== '전체' && c.getAttribute('data-cat') !== state.cat) ok = false;
      if (state.work !== '전체' && c.getAttribute('data-work') !== state.work) ok = false;
      if (state.pyeong !== '전체' && c.getAttribute('data-pyeong') !== state.pyeong) ok = false;
      if (state.region !== '전체' && c.getAttribute('data-region') !== state.region) ok = false;
      if (state.tag !== '전체') {
        var tags = (c.getAttribute('data-tags') || '').split('|');
        if (tags.indexOf(state.tag) === -1) ok = false;
      }
      if (ok && q) {
        var hay = (c.getAttribute('data-search') || '').toLowerCase();
        if (hay.indexOf(q) === -1) ok = false;
      }
      c.hidden = !ok;
      if (ok) shown++;
    });
    if (countEl) countEl.textContent = String(shown);
    if (emptyEl) emptyEl.classList.toggle('is-visible', shown === 0);
    syncButtons();
    writeParams();
  }

  listRoot.querySelectorAll('[data-group]').forEach(function (b) {
    b.addEventListener('click', function () {
      state[b.getAttribute('data-group')] = b.getAttribute('data-value');
      apply();
    });
  });

  if (moreBtn && subPanel) {
    moreBtn.addEventListener('click', function () {
      setPanel(moreBtn.getAttribute('aria-expanded') !== 'true');
    });
  }

  if (searchEl) {
    var t;
    searchEl.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () { state.q = searchEl.value; apply(); }, 120);
    });
    searchEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { state.q = searchEl.value; apply(); }
    });
  }
  if (resetEl) {
    resetEl.addEventListener('click', function () {
      state = { cat: '전체', work: '전체', tag: '전체', pyeong: '전체', region: '전체', q: '' };
      apply();
      setPanel(false);
    });
  }

  readParams();
  apply();
})();

/* ---- 공유하기 (navigator.share → 클립보드 복사 폴백 + 토스트) ---- */
(function () {
  'use strict';
  var SHARE_TITLE = '루트디자인 — 일상마저 아름답게';
  var SHARE_TEXT = '울산·인근 주거·상가·오피스 인테리어 포트폴리오';
  var toastTimer;

  function showToast(msg) {
    var t = document.getElementById('share-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'share-toast';
      t.className = 'share-toast';
      t.setAttribute('role', 'status');
      t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    void t.offsetWidth;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 2200);
  }

  function execCopy(url) {
    try {
      var ta = document.createElement('textarea');
      ta.value = url;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(ok ? '링크가 복사되었습니다.' : '주소창의 주소를 복사해 주세요.');
    } catch (e) {
      showToast('주소창의 주소를 복사해 주세요.');
    }
  }

  function copyLink(url) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        showToast('링크가 복사되었습니다.');
      }, function () { execCopy(url); });
    } else {
      execCopy(url);
    }
  }

  function onShareClick(e) {
    var btn = e.target.closest ? e.target.closest('[data-share]') : null;
    if (!btn) return;
    e.preventDefault();
    var url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: SHARE_TITLE, text: SHARE_TEXT, url: url }).catch(function (err) {
        if (err && err.name === 'AbortError') return;   /* 사용자가 공유 취소 → 조용히 */
        copyLink(url);
      });
    } else {
      copyLink(url);
    }
  }

  document.addEventListener('click', onShareClick);
})();
