/* Apply the thread-reference system to the existing clean up conversation. */
(() => {
  'use strict';

  const chunkTimes = new Map();
  const timeFormat = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles'
  });

  function completeChunk(node) {
    const key = node.dataset.owlChunk;
    if (!chunkTimes.has(key)) chunkTimes.set(key, new Date());
    const completed = chunkTimes.get(key);
    node.dateTime = completed.toISOString();
    node.textContent = timeFormat.format(completed);
    node.hidden = false;
  }

  function completeChunks(root) {
    if (root.matches?.('.owl-chunk-time')) completeChunk(root);
    root.querySelectorAll('.owl-chunk-time').forEach(completeChunk);
    root.querySelectorAll('.clean-new-divider').forEach(divider => { divider.hidden = false; });
  }

  function appendChunkTime(endpoint, key) {
    if (!endpoint || endpoint.querySelector(`.owl-chunk-time[data-owl-chunk="${key}"]`)) return;
    const stamp = document.createElement('time');
    stamp.className = 'owl-chunk-time';
    stamp.dataset.owlChunk = key;
    stamp.hidden = true;
    if (endpoint.matches('article')) endpoint.after(stamp);
    else endpoint.append(stamp);
  }

  function addChunkTimes(root) {
    const morning = root.querySelector('[data-pen-section="morning"]') ||
      root.querySelector('[data-source-id="tf-morning"]')?.closest('article');
    appendChunkTime(morning, 'morning');
    const revenue = responseGroup(root, 'revenue');
    const revenuePreview = revenue?.nextElementSibling;
    appendChunkTime(revenuePreview?.matches('.unfurl-block') ? revenuePreview : revenue, 'revenue');
    appendChunkTime(responseGroup(root, 'delivery'), 'delivery');
    const detail = root.querySelector('.unfurl-thread-detail');
    appendChunkTime(detail?.querySelector(':scope > .unfurl-block') || detail, 'drivers');
  }

  function shortReference(question) {
    const limit = 56;
    if (question.length <= limit) return question;
    const clipped = question.slice(0, limit - 3);
    return clipped.slice(0, clipped.lastIndexOf(' ')) + '...';
  }

  const threads = Object.freeze({
    revenue: Object.freeze({
      origin: '[data-source-id="tf-user-revenue"]',
      initialReplies: 2, initialUnread: 1, initialScroll: 'start',
      unreadSelector: '[data-thread-unread="revenue"]'
    }),
    delivery: Object.freeze({
      origin: '[data-source-id="tf-user-app"]',
      initialReplies: 1, initialUnread: 1, initialScroll: 'start',
      unreadSelector: '[data-thread-unread="delivery"]'
    })
  });

  function parse(html) {
    const template = document.createElement('template');
    template.innerHTML = html || '';
    return template;
  }

  function responseGroup(root, key) {
    const source = key === 'revenue' ? 'tf-revenue-summary' : 'tf-delivery';
    return root.querySelector(`[data-pen-section="${key}"]`) ||
      root.querySelector(`[data-source-id="${source}"]`)?.closest('article');
  }

  function addReference(group, key, question) {
    if (!group || group.querySelector(':scope > .clean-thread-reference')) return;
    group.dataset.threadReplyGroup = key;
    const reference = document.createElement('div');
    reference.className = 'clean-thread-reference';
    const label = document.createElement('span');
    label.textContent = 'replied to a thread: ';
    const link = document.createElement('a');
    link.className = 'unfurl-quoted-question';
    link.dataset.replyThread = key;
    link.href = key === 'revenue' ? '#tf-user-revenue' : '#tf-user-app';
    link.textContent = shortReference(question);
    link.title = question;
    reference.append(label, link);
    group.prepend(reference);
  }

  function decorateMain(html) {
    const template = parse(html);
    const root = template.content;
    // The reference label replaces the old connecting line and boxed quote.
    root.querySelectorAll('.unfurl-thread-connector, .unfurl-thread-cue').forEach(node => node.remove());
    for (const [key, thread] of Object.entries(threads)) {
      const origin = root.querySelector(thread.origin);
      const turn = origin?.closest('.unfurl-user-turn');
      if (!turn) continue;
      const question = origin.querySelector('.message-copy').textContent.trim();
      if (!turn.querySelector('.clean-thread-footer')) {
        const footer = document.createElement('div');
        footer.className = 'clean-thread-footer';
        const unread = document.createElement('a');
        unread.className = 'unfurl-thread-unread';
        unread.dataset.replyThread = key;
        unread.dataset.replyMode = 'unread';
        unread.href = `?view=latest-oct-28&thread=${key}&thread-mode=unread`;
        unread.textContent = thread.initialReplies === 1 ? '• Unread' : `• ${thread.initialUnread} Unread`;
        const replies = document.createElement('a');
        replies.className = 'unfurl-reply-count';
        replies.dataset.replyThread = key;
        replies.href = `?view=latest-oct-28&thread=${key}`;
        replies.textContent = `${thread.initialReplies} ${thread.initialReplies === 1 ? 'Reply' : 'Replies'}`;
        footer.append(unread, replies);
        turn.append(footer);
      }
      const group = responseGroup(root, key);
      addReference(group, key, question);
      if (key === 'delivery' && group) group.dataset.threadUnread = key;
      if (key === 'revenue') {
        const delayed = root.querySelector('.unfurl-thread-detail');
        addReference(delayed, key, question);
        if (delayed) {
          delayed.dataset.threadUnread = key;
          const divider = document.createElement('div');
          divider.className = 'new-divider clean-new-divider';
          divider.setAttribute('role', 'separator');
          divider.setAttribute('aria-label', 'New messages');
          divider.hidden = true;
          divider.innerHTML = '<span></span><span>NEW</span><span></span>';
          delayed.prepend(divider);
        }
      }
    }
    addChunkTimes(root);
    return template.innerHTML;
  }

  function getThreadHTML(key, mainHTML, defaultReplyHTML) {
    let template;
    if (key === 'delivery') {
      const main = parse(mainHTML).content;
      const origin = main.querySelector(threads.delivery.origin)?.closest('.unfurl-user-turn');
      const response = responseGroup(main, key);
      if (!origin || !response) return defaultReplyHTML;
      template = parse('<div class="pen-frame-transcript pen-frame-replies"></div>');
      const transcript = template.content.firstElementChild;
      const sourceTranscript = main.querySelector('.pen-frame-transcript');
      if (sourceTranscript) Object.assign(transcript.dataset, sourceTranscript.dataset);
      const stamp = parse(defaultReplyHTML).content.querySelector('.replies-date-stamp');
      if (stamp) transcript.append(stamp.cloneNode(true));
      transcript.append(origin.cloneNode(true), response.cloneNode(true));
      transcript.lastElementChild.dataset.threadUnread = key;
    } else {
      template = parse(defaultReplyHTML);
      const unread = template.content.querySelector('.unfurl-thread-detail');
      if (unread) unread.dataset.threadUnread = key;
    }
    // Parent/response relationships are implicit inside the isolated thread.
    template.content.querySelectorAll('.clean-thread-footer, .clean-thread-reference, .unfurl-thread-connector').forEach(node => node.remove());
    const unread = template.content.querySelector(`[data-thread-unread="${key}"]`);
    if (unread) {
      const divider = document.createElement('div');
      divider.className = 'new-divider reply-new-divider';
      divider.setAttribute('role', 'separator');
      divider.setAttribute('aria-label', 'New messages');
      divider.hidden = true;
      divider.innerHTML = '<span></span><span>NEW</span><span></span>';
      unread.prepend(divider);
    }
    addChunkTimes(template.content);
    return template.innerHTML;
  }

  for (const view of ['text-furling', 'multiple-bubbles', 'full-screen-workspace', 'latest-oct-27', 'latest-oct-28']) {
    if (window.MVPViews[view]) window.MVPViews[view].html = decorateMain(window.MVPViews[view].html);
  }
  window.MVPBubbleViews = Object.freeze(Object.fromEntries(Object.entries(window.MVPBubbleViews || {}).map(([key, value]) =>
    [key, Object.freeze({ ...value, html: decorateMain(value.html) })]
  )));
  window.CleanUpReplyPattern = Object.freeze({ threads, getThreadHTML, completeChunk, completeChunks });
})();
