/* Local-only interactions for the clean up prototype. */
(() => {
  'use strict';

  function start() {
    const byId = (id) => document.getElementById(id);
    const ui = Object.fromEntries([
      'chat-scroll', 'messages', 'message-form', 'message-input', 'message-send',
      'attach-button', 'attachment-input', 'attachments', 'thinking-button',
      'thinking-menu', 'mic-button', 'sidebar-toggle', 'sidebar-backdrop',
      'sidebar', 'sidebar-close', 'toast',
    ].map((id) => [id, byId(id)]));
    const messageLabel = ui['message-input'].getAttribute('aria-label') || 'Message';
    const sources = new Map();
    let pendingReply = false;
    const mobile = window.matchMedia('(max-width: 900px)');
    const sidebarShortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘B' : 'Ctrl+B';
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const bubblePlayback = window.MVPBubblePlayback?.create({ messages: ui.messages, scroll: ui['chat-scroll'], reducedMotion });
    let attachmentNames = [];
    let attachmentFiles = [];
    let sourceSequence = 0;
    let localChunkSequence = 0;
    let toastTimer;
    let mode = 'Thinking';
    let listening = false;
    let sidebarOpen = false;
    let currentView = 'text-only';
    let currentStateKey = 'text-only';
    let freshConversation = false;
    let conversationGeneration = 0;
    let closingHistory = false;
    let activeThread = null;
    let activeThreadMode = 'replies';
    const threadActivity = new Map();
    const deliveredGroups = new WeakSet();
    const threadTitles = new Map();
    const viewStates = new Map();
    const replyViews = Object.freeze({
      'text-furling': 'clicked-replies',
      'multiple-bubbles': 'multiple-bubbles-replies',
      'full-screen-workspace': 'full-screen-workspace-replies',
      'latest-oct-27': 'latest-oct-27-replies',
      'latest-oct-28': 'latest-oct-28-replies'
    });
    const replyThreads = Object.freeze({
      revenue: Object.freeze({
        origin: '[data-source-id="tf-user-revenue"]', initialScroll: 'start',
        unreadSelector: '[data-thread-unread="revenue"]'
      }),
      ...(window.CleanUpReplyPattern?.threads || {})
    });
    const replyBase = (view = currentView) => Object.keys(replyViews).find(base => base === view || replyViews[base] === view);
    const isReplyView = (view = currentView) => Object.values(replyViews).includes(view);
    const agentProfile = byId('chief-profile');
    const agentHeader = agentProfile?.closest('.agent-header');
    const HEADER_SCROLL_IDLE = 300;
    let headerScrolling = false;
    let headerScrollTimer = 0;
    function syncAgentHeader() {
      if (!agentProfile) return;
      const threshold = agentProfile.classList.contains('is-compact') ? 8 : 48;
      const working = pendingReply || bubblePlayback?.isWorking();
      const compact = !working && headerScrolling && !isReplyView() &&
        replyBase() === 'latest-oct-28' && ui['chat-scroll'].scrollTop > threshold;
      agentProfile.classList.toggle('is-compact', compact);
      agentHeader?.classList.toggle('is-compact', compact);
    }
    function expandAgentHeader() {
      clearTimeout(headerScrollTimer);
      headerScrolling = false;
      syncAgentHeader();
    }
    ui['chat-scroll'].addEventListener('scroll', () => {
      clearTimeout(headerScrollTimer);
      headerScrolling = true;
      syncAgentHeader();
      headerScrollTimer = window.setTimeout(() => {
        if (ui.messages.dataset.playback === 'playing') return;
        expandAgentHeader();
      }, HEADER_SCROLL_IDLE);
    }, { passive: true });
    ui.messages.addEventListener('animation-playback-state', expandAgentHeader);
    ui.messages.addEventListener('owl-work-state', expandAgentHeader);
    window.addEventListener('mvp-workspace-open', expandAgentHeader);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) expandAgentHeader();
    });
    function viewPresentation(view) {
      const definition = window.MVPViews?.[view];
      if (replyBase(view) !== 'multiple-bubbles') return { key: view, html: definition?.html };
      // Read the URL directly: popstate reaches this controller before the version menu.
      const requested = new URL(location.href).searchParams.get('bubbles')?.trim().replace(/[\s,]+$/, '');
      const templates = window.MVPBubbleViews || {};
      const format = Object.prototype.hasOwnProperty.call(templates, requested) ? requested : 'original';
      const template = templates[format];
      return {
        key: `${view}::${format}`,
        html: template?.[isReplyView(view) ? 'replyHtml' : 'html'] ?? definition?.html
      };
    }
    const closeRepliesButton = document.createElement('button');
    closeRepliesButton.type = 'button';
    closeRepliesButton.className = 'replies-close';
    closeRepliesButton.hidden = true;
    closeRepliesButton.setAttribute('aria-label', 'Close replies and return to conversation');
    closeRepliesButton.innerHTML = '<svg viewBox="0 0 29.767 29.767" fill="none" aria-hidden="true"><path d="M23.876 23.876 5.891 5.891m0 17.985L23.876 5.891" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    document.querySelector('.main').append(closeRepliesButton);
    const replyOpeners = new Map();
    let replyEntryToken = `replies-${Date.now()}-${Math.random()}`;
    let outsidePointer = null;
    const mainPane = document.querySelector('.main');
    const mainLabel = mainPane.getAttribute('aria-label');
    const replyBackdrop = document.createElement('div');
    replyBackdrop.className = 'reply-context-backdrop';
    replyBackdrop.setAttribute('aria-hidden', 'true');
    replyBackdrop.inert = true;
    const replyVeil = document.createElement('div');
    replyVeil.className = 'reply-context-veil';
    replyVeil.setAttribute('aria-hidden', 'true');
    replyBackdrop.hidden = replyVeil.hidden = true;
    mainPane.prepend(replyBackdrop, replyVeil);

    function captureReplyContext(parentHTML) {
      const conversation = ui['chat-scroll'].querySelector('.conversation');
      const bounds = conversation.getBoundingClientRect();
      const paneBounds = mainPane.getBoundingClientRect();
      const computed = getComputedStyle(conversation);
      const snapshot = conversation.cloneNode(true);
      snapshot.className = 'reply-context-content';
      snapshot.style.cssText = `position:absolute;left:${bounds.left - paneBounds.left}px;top:0;width:${bounds.width}px;height:${bounds.height}px;display:${computed.display};flex-direction:${computed.flexDirection};justify-content:${computed.justifyContent};padding-top:${computed.paddingTop};padding-bottom:${computed.paddingBottom};transform:translateY(${-ui['chat-scroll'].scrollTop}px)`;
      snapshot.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      snapshot.querySelectorAll('[autofocus]').forEach(node => node.removeAttribute('autofocus'));
      const snapshotMessages = snapshot.querySelector('.messages');
      if (snapshotMessages) {
        snapshotMessages.style.gap = getComputedStyle(ui.messages).gap;
        if (parentHTML) {
          snapshotMessages.innerHTML = parentHTML;
          snapshot.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
        }
      }
      replyBackdrop.replaceChildren(snapshot);
    }

    function syncReplyPopup(open) {
      replyBackdrop.hidden = replyVeil.hidden = !open;
      ui.sidebar.inert = open;
      ui['sidebar-toggle'].inert = open;
      agentProfile.inert = open;
      if (open) {
        mainPane.setAttribute('role', 'dialog');
        mainPane.setAttribute('aria-modal', 'true');
        mainPane.setAttribute('aria-label', `Reply thread: ${threadSnapshot().find(thread => thread.key === activeThread)?.title || activeThread}`);
      } else {
        mainPane.removeAttribute('role');
        mainPane.removeAttribute('aria-modal');
        if (mainLabel) mainPane.setAttribute('aria-label', mainLabel);
        else mainPane.removeAttribute('aria-label');
        replyBackdrop.replaceChildren();
      }
    }

    function syncUnreadDivider(mode) {
      ui.messages.querySelectorAll('.reply-new-divider').forEach(node => { node.hidden = mode !== 'unread'; });
    }

    function requestedThread() {
      if (freshConversation || closingHistory) return null;
      const key = new URL(location.href).searchParams.get('thread');
      return Object.prototype.hasOwnProperty.call(replyThreads, key) ? key : null;
    }

    const requestedThreadMode = () => new URL(location.href).searchParams.get('thread-mode') === 'unread' ? 'unread' : 'replies';

    function activityFor(key, baseView = replyBase() || currentView) {
      const stateKey = `${viewPresentation(baseView).key}::thread:${key}`;
      if (!threadActivity.has(stateKey)) threadActivity.set(stateKey, { replies: 0, unread: 0 });
      return threadActivity.get(stateKey);
    }

    // One response can span several bubbles. Count it once, even after returning from a thread.
    function recordReply(group, base = replyBase()) {
      const key = group.dataset.threadReplyGroup;
      if (!replyThreads[key] || deliveredGroups.has(group)) return;
      deliveredGroups.add(group);
      const activity = activityFor(key, base);
      activity.replies += 1;
      if (group.dataset.threadUnread === key) activity.unread += 1;
    }
    function recordTranscript(root, base = replyBase()) {
      root.querySelectorAll('[data-thread-reply-group]').forEach(group => recordReply(group, base));
    }
    ui.messages.addEventListener('thread-reply-arrived', event => {
      recordReply(event.detail);
      syncReplyLinks();
    });
    ui.messages.addEventListener('animation-playback-state', () => {
      if (ui.messages.dataset.playback || freshConversation || isReplyView()) return;
      // Skipping playback reveals all remaining replies at once.
      recordTranscript(ui.messages);
      syncReplyLinks();
    });

    function threadSnapshot() {
      if (freshConversation || !replyBase()) return [];
      const base = replyBase();
      let template;
      return Object.entries(replyThreads).map(([key, thread]) => {
        if (!threadTitles.has(key)) {
          template ||= document.createElement('template');
          if (!template.content.childNodes.length) template.innerHTML = viewPresentation(base).html;
          const origin = template.content.querySelector(thread.origin);
          threadTitles.set(key, origin ? sourceText(origin) : key);
        }
        const activity = activityFor(key, base);
        return {key, title: threadTitles.get(key), replyCount: activity.replies, unreadCount: activity.unread};
      });
    }
    window.CleanUpThreads = Object.freeze({getState: threadSnapshot});

    function announceThreadState(key) {
      const activity = activityFor(key);
      window.dispatchEvent(new CustomEvent('clean-up-thread-state', {
        detail: { key, replyCount: activity.replies, unreadCount: activity.unread }
      }));
    }

    function markThreadRead(key) {
      const activity = activityFor(key);
      if (!activity.unread) return;
      activity.unread = 0;
      syncReplyLinks();
      announceThreadState(key);
    }

    function positionAtFirstUnread(key) {
      const selector = replyThreads[key]?.unreadSelector;
      const firstUnread = selector && ui.messages.querySelector(selector);
      if (!firstUnread) return;
      const scroll = ui['chat-scroll'];
      const padding = parseFloat(getComputedStyle(scroll).scrollPaddingTop) || 16;
      const top = scroll.scrollTop + firstUnread.getBoundingClientRect().top - scroll.getBoundingClientRect().top - padding;
      bubblePlayback?.restoreScrollState({ top: Math.max(0, top), following: false });
    }

    function clearThreadLocation() {
      const url = new URL(location.href);
      url.searchParams.delete('thread');
      url.searchParams.delete('thread-mode');
      const state = { ...history.state };
      delete state.mvpRepliesEntry;
      history.replaceState(state, '', url);
    }

    function replyURL(key = 'revenue', mode = 'replies') {
      const url = new URL(location.href);
      url.searchParams.set('view', replyBase() || 'latest-oct-28');
      url.searchParams.set('thread', key);
      if (mode === 'unread') url.searchParams.set('thread-mode', 'unread');
      else url.searchParams.delete('thread-mode');
      url.hash = '';
      return url;
    }

    function syncReplyLinks() {
      ui.messages.querySelectorAll('.unfurl-reply-count, .unfurl-thread-unread, [data-reply-mode="unread"]').forEach(link => {
        const key = link.dataset.replyThread || 'revenue';
        if (!replyThreads[key]) return;
        const unread = link.dataset.replyMode === 'unread' || link.classList.contains('unfurl-thread-unread');
        const activity = activityFor(key);
        link.dataset.replyThread = key;
        link.href = replyURL(key, unread ? 'unread' : 'replies').href;
        if (unread) {
          link.dataset.replyMode = 'unread';
          link.hidden = activity.unread === 0;
          link.textContent = activity.replies === 1 ? '• Unread' : `• ${activity.unread} Unread`;
          link.setAttribute('aria-label', `Open ${activity.unread} unread ${activity.unread === 1 ? 'reply' : 'replies'}`);
        } else {
          const footer = link.closest('.clean-thread-footer');
          if (footer) footer.hidden = activity.replies === 0;
          link.textContent = `${activity.replies} ${activity.replies === 1 ? 'Reply' : 'Replies'}`;
          link.setAttribute('aria-label', `Open ${activity.replies} ${activity.replies === 1 ? 'reply' : 'replies'}`);
        }
      });
      Object.entries(replyThreads).forEach(([key, thread]) => {
        const origin = ui.messages.querySelector(thread.origin);
        if (origin && !origin.id) origin.id = key === 'revenue' ? 'tf-user-revenue' : `clean-up-origin-${key}`;
      });
      ui.messages.querySelectorAll('.unfurl-quoted-question').forEach(link => {
        const key = link.dataset.replyThread || 'revenue';
        if (!replyThreads[key]) return;
        const origin = ui.messages.querySelector(replyThreads[key].origin);
        link.href = `#${origin?.id || (key === 'revenue' ? 'tf-user-revenue' : `clean-up-origin-${key}`)}`;
        link.dataset.replyThread = key;
        link.setAttribute('aria-label', 'Go to the original question');
      });
      window.dispatchEvent(new Event('clean-up-thread-state'));
    }

    function closeReplies({ replace = false, restoreFocus = true } = {}) {
      if (!isReplyView()) return;
      const baseView = replyBase();
      const ownsEntry = !replace && history.state?.mvpRepliesEntry === replyEntryToken;
      closingHistory = ownsEntry;
      if (!ownsEntry) clearThreadLocation();
      // Restore synchronously so a workspace opened by this same click captures
      // the main conversation's reading position, not the thread's position.
      renderView(baseView, window.MVPViews[baseView].label, { threadKey: null, restoreFocus });
      outsidePointer = null;
      if (ownsEntry) history.back();
    }
    closeRepliesButton.addEventListener('click', () => closeReplies());

    function jumpToMessage(origin, { finishPlayback = true } = {}) {
      if (!origin || !ui.messages.contains(origin) || isReplyView()) return;
      if (finishPlayback) bubblePlayback?.finish();
      else if (origin.closest('[hidden]') || !origin.getClientRects().length) return;
      const scroll = ui['chat-scroll'];
      const padding = parseFloat(getComputedStyle(scroll).scrollPaddingTop) || 130;
      const top = scroll.scrollTop + origin.getBoundingClientRect().top - scroll.getBoundingClientRect().top - padding;
      bubblePlayback?.restoreScrollState({ top: Math.max(0, top), following: false });
      origin.tabIndex = -1;
      origin.focus({ preventScroll: true });
    }

    function jumpToOrigin(key) {
      const selector = replyThreads[key]?.origin;
      jumpToMessage(selector && ui.messages.querySelector(selector));
    }
    window.addEventListener('clean-up-index-jump', event => jumpToMessage(event.detail?.target, { finishPlayback: false }));

    function openThread(key, mode = 'unread', opener) {
      if (closingHistory || freshConversation || !replyThreads[key] || !replyBase()) return;
      window.MVPFullscreenWorkspace?.close({restoreFocus:false, immediate:true});
      const baseView = replyBase();
      const threadStateKey = `${viewPresentation(baseView).key}::thread:${key}`;
      if (opener) replyOpeners.set(threadStateKey, opener);
      const nextMode = mode === 'unread' ? 'unread' : 'replies';
      const historyMethod = isReplyView() ? 'replaceState' : 'pushState';
      const nextHistory = { ...history.state };
      if (historyMethod === 'pushState') nextHistory.mvpRepliesEntry = replyEntryToken;
      history[historyMethod](nextHistory, '', replyURL(key, nextMode));
      renderView(baseView, window.MVPViews[baseView].label);
      setSidebarOpen(false);
    }
    window.addEventListener('clean-up-thread-open', event => {
      openThread(event.detail?.key, event.detail?.mode, event.detail?.opener);
    });
    ui.messages.addEventListener('click', event => {
      const link = event.target.closest('.unfurl-reply-count, .unfurl-quoted-question, .unfurl-thread-unread, [data-reply-mode="unread"]');
      if (!link || !replyViews[currentView] || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const key = link.dataset.replyThread || 'revenue';
      if (link.classList.contains('unfurl-quoted-question')) { jumpToOrigin(key); return; }
      openThread(key, link.dataset.replyMode === 'unread' ? 'unread' : 'replies', link);
    });

    function blankThreadMargin(event) {
      if (!isReplyView()) return false;
      const target = event.target;
      const main = document.querySelector('.main');
      if (!main.contains(target)) return false;
      for (const protectedArea of [agentHeader, document.querySelector('.composer-dock')]) {
        const rect = protectedArea?.getBoundingClientRect();
        if (rect && event.clientX >= rect.left && event.clientX <= rect.right &&
            event.clientY >= rect.top && event.clientY <= rect.bottom) return false;
      }
      return target === main || target === ui['chat-scroll'] || target === ui['chat-scroll'].querySelector('.conversation');
    }
    document.addEventListener('pointerdown', event => {
      outsidePointer = event.button === 0 && blankThreadMargin(event)
        ? { x: event.clientX, y: event.clientY, key: currentStateKey } : null;
    }, true);
    document.addEventListener('pointercancel', () => { outsidePointer = null; }, true);
    document.addEventListener('click', event => {
      const start = outsidePointer;
      outsidePointer = null;
      if (!start || start.key !== currentStateKey || !blankThreadMargin(event)) return;
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6 || !window.getSelection()?.isCollapsed) return;
      closeReplies();
    });
    const leaveRepliesForWorkspace = () => closeReplies({ replace: true, restoreFocus: false });
    window.addEventListener('mvp-workspace-before-open', leaveRepliesForWorkspace);
    document.addEventListener('click', event => {
      if (event.target.closest('#chief-profile')) leaveRepliesForWorkspace();
    }, true);

    function announce(message) {
      if (!ui.toast) return;
      clearTimeout(toastTimer);
      ui.toast.textContent = message;
      ui.toast.hidden = false;
      ui.toast.classList.add('is-visible');
      toastTimer = window.setTimeout(() => {
        ui.toast.classList.remove('is-visible');
        ui.toast.hidden = true;
      }, 3400);
    }

    function autosize(input) {
      if (!input) return;
      if (input === ui['message-input'] && window.LeanOutComposer) {
        window.LeanOutComposer.resize(input);
        return;
      }
      const minimum = 17;
      input.style.height = `${minimum}px`;
      const cssMaximum = Number.parseFloat(window.getComputedStyle(input).maxHeight);
      const maximum = Math.min(140, Number.isFinite(cssMaximum) ? cssMaximum : 140);
      const height = Math.min((input.value ? Math.max(input.scrollHeight, minimum) : minimum), maximum);
      input.style.height = `${height}px`;
      input.style.overflowY = input.scrollHeight > maximum ? 'auto' : 'hidden';
    }

    function updateSendButtons() {
      if (ui['message-send']) {
        ui['message-send'].disabled = pendingReply || (!ui['message-input']?.value.trim() && !attachmentNames.length);
      }
    }

    function scrollToBottom(container, { force = false } = {}) {
      if (!container) return;
      if (container === ui['chat-scroll'] && bubblePlayback?.followLatest) {
        return bubblePlayback.followLatest({ force });
      }
      const requestedFromState = currentStateKey;
      requestAnimationFrame(() => {
        if (currentStateKey !== requestedFromState) return;
        container.scrollTo({
          top: container.scrollHeight,
          behavior: reducedMotion.matches ? 'auto' : 'smooth'
        });
      });
    }

    window.addEventListener('clean-up-follow-latest', async () => {
      await scrollToBottom(ui['chat-scroll'], { force: true });
      window.dispatchEvent(new Event('clean-up-follow-settled'));
    });

    function sourceText(node) {
      const copy = node.querySelector('.message-copy');
      if (copy) return copy.textContent.trim();
      const clone = node.cloneNode(true);
      clone.querySelectorAll('button, .message-meta, .owl-chunk-time, .sr-only').forEach((element) => element.remove());
      return clone.textContent.trim();
    }

    function registerSource(node) {
      const id = node.dataset.sourceId || `report-${++sourceSequence}`;
      node.dataset.sourceId = id;
      sources.set(id, { text: sourceText(node), node });
    }

    function makeMessage(role, value, files = []) {
      const article = document.createElement('article');
      article.className = `message ${role === 'user' ? 'user-message' : 'assistant-message'}`;
      article.dataset.demoMessage = 'true';
      const meta = document.createElement('div');
      meta.className = 'message-meta';
      const author = document.createElement('span');
      author.className = 'message-author';
      author.textContent = role === 'user' ? 'You' : 'Owl';
      meta.append(author);
      const copy = document.createElement('div');
      copy.className = 'message-copy';
      copy.textContent = value;
      article.append(meta, copy);
      if (files.length) {
        const list = document.createElement('ul');
        list.className = 'message-attachments';
        files.forEach((name) => {
          const item = document.createElement('li');
          item.textContent = name;
          list.append(item);
        });
        article.append(list);
      }
      if (role === 'assistant') {
        const time = document.createElement('time');
        time.className = 'owl-chunk-time';
        time.dataset.owlChunk = `local-${conversationGeneration}-${++localChunkSequence}`;
        time.hidden = true;
        article.append(time);
      }
      return article;
    }

    function responseFor(question) {
      if (freshConversation) return {text:'I can help you work through that. Tell me a little more about what you would like to look up, draft, or keep an eye on.'};
      const report = [...sources.values()].filter((entry) => !entry.node.dataset.demoMessage);
      const words = question.toLowerCase().match(/[a-z0-9]+/g) || [];
      const usefulWords = words.filter((word) => word.length > 3 || /sql|api|seo|mql/.test(word));
      const match = report.map((entry) => ({
        ...entry,
        score: usefulWords.reduce((score, word) => score + (entry.text.toLowerCase().includes(word) ? 1 : 0), 0)
      })).sort((a, b) => b.score - a.score)[0];
      if (match?.score) {
        // The first completion marker following the matched source identifies
        // its authored response context, without guessing from the question.
        const stamp = [...ui.messages.querySelectorAll('.owl-chunk-time')].find(node =>
          match.node.contains(node) || Boolean(match.node.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING));
        return {text:`From the displayed report: ${match.text}`, context:stamp?.dataset.owlChunk};
      }
      return {text:'I can help you review the findings shown above. Ask about a metric in the report to explore it further. This preview uses the displayed report only.'};
    }

    function renderAttachments() {
      if (!ui.attachments) return;
      ui.attachments.replaceChildren();
      attachmentNames.forEach((name, index) => {
        const chip = document.createElement('span');
        chip.className = 'attachment-chip';
        const label = document.createElement('span');
        label.textContent = name;
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.textContent = '×';
        remove.setAttribute('aria-label', `Remove ${name}`);
        remove.addEventListener('click', () => {
          attachmentNames.splice(index, 1);
          attachmentFiles.splice(index, 1);
          renderAttachments();
          updateSendButtons();
          ui['message-input']?.focus();
        });
        chip.append(label, remove);
        ui.attachments.append(chip);
      });
      ui.attachments.hidden = !attachmentNames.length;
    }

    // Use the normal outgoing bubble without submitting the composer or generating a second reply.
    ui.messages.addEventListener('goal-edit-request', event => {
      const { title, card } = event.detail;
      const message = makeMessage('user', `I want to edit ${title}`);
      message.querySelector('.message-meta').remove();
      message.setAttribute('aria-label', 'You');
      bubblePlayback.appendMessage(message);
      card.hidden = true;
      ui.messages.append(card);
      scrollToBottom(ui['chat-scroll'], {force:true});

      // Keep the response in its original conversation even if the user navigates away.
      function updateTurn(change) {
        const top = ui.messages.offsetTop;
        change();
        if (card.isConnected) bubblePlayback.followLatest({shift: Math.max(0, top - ui.messages.offsetTop)});
      }
      if (reducedMotion.matches) {
        card.hidden = false;
        requestAnimationFrame(() => {
          if (card.isConnected) scrollToBottom(ui['chat-scroll'], {force:true});
        });
        return;
      }
      const dots = document.createElement('div');
      dots.className = 'bubble-typing';
      dots.setAttribute('role', 'status');
      dots.setAttribute('aria-label', 'Owl is typing');
      dots.innerHTML = '<span></span><span></span><span></span>';
      setTimeout(() => {
        if (!card.isConnected || card.classList.contains('gc-done')) {
          card.hidden = false;
          return;
        }
        updateTurn(() => {
          card.classList.add('gc-waiting');
          card.prepend(dots);
          card.hidden = false;
        });
        setTimeout(() => {
          updateTurn(() => {
            dots.remove();
            card.classList.remove('gc-waiting');
          });
          if (card.isConnected && document.activeElement === document.body) card.querySelector('h2')?.focus({preventScroll:true});
        }, 1450);
      }, 520);
    });

    function sendMain(event) {
      event?.preventDefault();
      const value = ui['message-input']?.value.trim() || '';
      if (pendingReply || (!value && !attachmentNames.length) || !ui.messages) return;
      bubblePlayback?.finish();
      const answer = isReplyView() ? {text:''} : value ? responseFor(value) : {text:'The filenames are attached to this conversation. This local preview does not read or upload file contents.'};
      const response = answer.text;
      const userMessage = makeMessage('user', value, attachmentNames);
      const animateMessages = replyBase() === 'latest-oct-28';
      if (animateMessages) bubblePlayback.appendMessage(userMessage);
      else ui.messages.append(userMessage);
      attachmentNames = [];
      attachmentFiles = [];
      renderAttachments();
      ui['message-input'].value = '';
      autosize(ui['message-input']);
      updateSendButtons();
      window.dispatchEvent(new Event('clean-up-follow-latest'));
      ui['message-input'].focus();
      if (isReplyView()) {
        if (activeThread) {
          activityFor(activeThread).replies += 1;
          syncReplyLinks();
          announceThreadState(activeThread);
        }
        return;
      }
      const generation = conversationGeneration;
      const sentFromState = currentStateKey;
      pendingReply = true;
      updateSendButtons();
      function completeResponse() {
        pendingReply = false;
        updateSendButtons();
        if (generation !== conversationGeneration) return;
        const message = makeMessage('assistant', response);
        message.classList.add('message-source');
        if (currentStateKey === sentFromState) {
          if (animateMessages) bubblePlayback.appendMessage(message);
          else {
            window.CleanUpReplyPattern?.completeChunks(message);
            ui.messages.append(message);
          }
          registerSource(message);
          scrollToBottom(ui['chat-scroll']);
        } else {
          window.CleanUpReplyPattern?.completeChunks(message);
          viewStates.get(sentFromState)?.nodes.push(message);
        }
        expandAgentHeader();
      }
      if (animateMessages && !reducedMotion.matches) {
        bubblePlayback.runWork({content:response, context:answer.context, onComplete:completeResponse});
      } else completeResponse();
    }

    function closeMenu() {
      if (ui['thinking-menu']) ui['thinking-menu'].hidden = true;
      ui['thinking-button']?.setAttribute('aria-expanded', 'false');
    }

    function syncSidebarButton() {
      const expanded = mobile.matches ? sidebarOpen : !document.body.classList.contains('sidebar-collapsed');
      ui.sidebar?.classList.toggle('is-compact', !expanded);
      const button = ui['sidebar-close'];
      button?.setAttribute('aria-expanded', String(expanded));
      button?.setAttribute('aria-controls', 'sidebar');
      button?.setAttribute('aria-keyshortcuts', 'Meta+B Control+B');
      button?.setAttribute('aria-label', expanded ? 'Collapse sidebar' : 'Expand sidebar');
      if (button) button.title = `${expanded ? 'Collapse' : 'Expand'} sidebar (${sidebarShortcut})`;
    }

    function setSidebarOpen(open, focus = false) {
      sidebarOpen = mobile.matches && open;
      document.body.classList.toggle('sidebar-open', sidebarOpen);
      ui.sidebar?.classList.toggle('is-open', sidebarOpen);
      if (ui['sidebar-backdrop']) ui['sidebar-backdrop'].hidden = !sidebarOpen;
      if (ui.sidebar) {
        ui.sidebar.inert = isReplyView();
        ui.sidebar.removeAttribute('aria-hidden');
        if (sidebarOpen) {
          ui.sidebar.setAttribute('role', 'dialog');
          ui.sidebar.setAttribute('aria-modal', 'true');
        } else {
          ui.sidebar.removeAttribute('aria-modal');
          ui.sidebar.removeAttribute('role');
        }
      }
      document.querySelector('.main').inert = sidebarOpen;
      const versions = document.querySelector('.prototype-versions');
      if (versions) versions.inert = sidebarOpen;
      syncSidebarButton();
      if (focus) ui['sidebar-close']?.focus();
    }

    function setDesktopCollapsed(collapsed) {
      document.body.classList.toggle('sidebar-collapsed', collapsed);
      ui.sidebar?.classList.toggle('is-collapsed', collapsed);
      ui.sidebar.inert = isReplyView();
      ui.sidebar.removeAttribute('aria-hidden');
      syncSidebarButton();
    }

    function syncSidebar() {
      setSidebarOpen(false);
      if (mobile.matches) setDesktopCollapsed(false);
      syncSidebarButton();
    }

    function syncListening() {
      ui['mic-button']?.classList.toggle('is-listening', listening);
      ui['mic-button']?.setAttribute('aria-pressed', String(listening));
      ui['mic-button']?.setAttribute('aria-label', listening ? 'Stop microphone preview' : 'Start microphone preview');
    }

    function settleComposerLayout() {
      const elements = [ui['message-form'], ui['message-input']];
      const transitions = elements.map(node => [node, node.style.getPropertyValue('transition'), node.style.getPropertyPriority('transition')]);
      elements.forEach(node => node.style.setProperty('transition', 'none', 'important'));
      autosize(ui['message-input']);
      const scrollRect = ui['chat-scroll'].getBoundingClientRect();
      const dockRect = document.querySelector('.main > .composer-dock').getBoundingClientRect();
      ui['chat-scroll'].style.setProperty('--lean-out-composer-clearance', `${Math.max(0, scrollRect.bottom - dockRect.top)}px`);
      ui['chat-scroll'].getBoundingClientRect();
      transitions.forEach(([node, value, priority]) => value
        ? node.style.setProperty('transition', value, priority) : node.style.removeProperty('transition'));
    }

    function renderView(view, label, { threadKey = requestedThread(), threadMode = requestedThreadMode(), restoreFocus = true } = {}) {
      if (freshConversation) {
        view = 'latest-oct-28';
        threadKey = null;
        document.body.dataset.prototypeView = view;
        if (new URL(location.href).searchParams.has('thread') || new URL(location.href).searchParams.has('thread-mode') || history.state?.mvpRepliesEntry) clearThreadLocation();
      }
      const baseView = replyBase(view) || view;
      const nextThread = replyViews[baseView] && replyThreads[threadKey] ? threadKey : null;
      const nextView = nextThread ? replyViews[baseView] : baseView;
      const mainPresentation = viewPresentation(baseView);
      const template = viewPresentation(nextView);
      const html = nextThread && window.CleanUpReplyPattern?.getThreadHTML
        ? window.CleanUpReplyPattern.getThreadHTML(nextThread, mainPresentation.html, template.html) : template.html;
      const presentation = { ...template, html, key: nextThread ? `${mainPresentation.key}::thread:${nextThread}` : mainPresentation.key };
      if (presentation.key === currentStateKey) {
        const changedMode = activeThreadMode !== threadMode;
        activeThreadMode = nextThread ? threadMode : 'replies';
        syncReplyLinks();
        syncAgentHeader();
        syncUnreadDivider(threadMode);
        if (nextThread && changedMode && threadMode === 'replies') {
          bubblePlayback?.restoreScrollState({ top: 0, following: false });
        }
        if (nextThread && threadMode === 'unread' && (changedMode || activityFor(nextThread, baseView).unread)) {
          positionAtFirstUnread(nextThread);
          markThreadRead(nextThread);
        }
        return;
      }
      const leavingReplies = isReplyView();
      const leavingThreadKey = currentStateKey;
      const leavingThread = activeThread;
      const definition = window.MVPViews?.[nextView];
      if (view !== 'text-only' && !definition) return;
      const reading = bubblePlayback?.getScrollState() || { top: ui['chat-scroll'].scrollTop, following: false };
      if (nextThread && !leavingReplies) captureReplyContext(currentStateKey === mainPresentation.key ? null : mainPresentation.html);
      bubblePlayback?.finish();
      closeMenu();
      viewStates.set(currentStateKey, {
        nodes: [...ui.messages.childNodes],
        scrollTop: reading.top,
        scrollState: reading,
        draft: ui['message-input'].value,
        attachments: [...attachmentNames],
        files: [...attachmentFiles],
        listening,
        mode,
        threadMode: activeThreadMode
      });
      // A direct thread URL still needs an untouched parent to return to.
      if (nextThread && !viewStates.has(mainPresentation.key)) {
        const parent = document.createElement('template');
        parent.innerHTML = mainPresentation.html;
        recordTranscript(parent.content, baseView);
        viewStates.set(mainPresentation.key, {
          nodes: [...parent.content.childNodes], draft: '', attachments: [], files: [],
          scrollTop: 0, scrollState: { top: 0, following: false }, listening: false, mode: 'Thinking'
        });
      }
      const previous = viewStates.get(presentation.key);
      const playInitialReport = !previous && nextView === 'latest-oct-28' && !location.hash &&
        !reducedMotion.matches && Boolean(bubblePlayback);
      if (previous) ui.messages.replaceChildren(...previous.nodes);
      else ui.messages.innerHTML = presentation.html;
      currentView = nextView;
      currentStateKey = presentation.key;
      activeThread = nextThread;
      activeThreadMode = nextThread ? threadMode : 'replies';
      ui.messages.dataset.view = nextView;
      const repliesOpen = Boolean(nextThread);
      if (!repliesOpen && !playInitialReport && !freshConversation) recordTranscript(ui.messages, baseView);
      document.body.classList.toggle('replies-open', repliesOpen);
      syncReplyPopup(repliesOpen);
      closeRepliesButton.hidden = !repliesOpen;
      ui['message-input'].setAttribute('aria-label', repliesOpen ? `Reply in ${nextThread} thread` : messageLabel);
      ui['message-send'].setAttribute('aria-label', repliesOpen ? 'Send reply' : 'Send message');
      syncReplyLinks();
      sources.clear();
      ui.messages.querySelectorAll('.message-source').forEach(registerSource);
      if (!playInitialReport) window.CleanUpReplyPattern?.completeChunks(ui.messages);
      syncUnreadDivider(threadMode);
      ui['message-input'].value = previous?.draft || '';
      attachmentNames = previous?.attachments ? [...previous.attachments] : [];
      attachmentFiles = previous?.files ? [...previous.files] : [];
      if (ui['attachment-input']) ui['attachment-input'].value = '';
      listening = previous?.listening || false;
      mode = previous?.mode || 'Thinking';
      syncListening();
      renderAttachments();
      settleComposerLayout();
      updateSendButtons();
      const initialTop = repliesOpen && replyThreads[nextThread].initialScroll === 'end'
        ? Math.max(0, ui['chat-scroll'].scrollHeight - ui['chat-scroll'].clientHeight) : 0;
      const restoreReading = previous && (!repliesOpen || previous.threadMode === threadMode);
      bubblePlayback?.restoreScrollState(restoreReading ? previous.scrollState : { top: initialTop, following: repliesOpen });
      if (repliesOpen && threadMode === 'unread') {
        positionAtFirstUnread(nextThread);
        markThreadRead(nextThread);
      }
      expandAgentHeader();
      document.title = `clean up · ${repliesOpen ? 'Clicked replies' : label || definition?.label || 'Text only'}`;
      if (playInitialReport) bubblePlayback.play();
      if (repliesOpen && !leavingReplies && !reducedMotion.matches) {
        replyVeil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
        ui['chat-scroll'].querySelector('.conversation').animate([
          { opacity: 0, transform: 'translateY(16px) scale(.985)' },
          { opacity: 1, transform: 'none' }
        ], { duration: 260, easing: 'cubic-bezier(.22, 1, .36, 1)' });
      }
      if (repliesOpen && restoreFocus) closeRepliesButton.focus({ preventScroll: true });
      else if (leavingReplies && restoreFocus) {
        const replyOpener = replyOpeners.get(leavingThreadKey);
        const visibleOpener = replyOpener?.isConnected && !replyOpener.hidden && replyOpener.getClientRects().length
          ? replyOpener : [...ui.messages.querySelectorAll('.unfurl-reply-count')].find(link =>
            link.dataset.replyThread === leavingThread && !link.hidden && link.getClientRects().length);
        visibleOpener?.focus({ preventScroll: true });
      }
    }

    function resetConversation() {
      conversationGeneration += 1;
      replyEntryToken = `replies-${Date.now()}-${Math.random()}`;
      closingHistory = false;
      activeThread = null;
      activeThreadMode = 'replies';
      freshConversation = true;
      threadActivity.clear();
      outsidePointer = null;
      clearThreadLocation();
      bubblePlayback?.finish();
      pendingReply = false;
      viewStates.clear();
      replyOpeners.clear();
      sources.clear();
      window.MVPFullscreenWorkspace?.close({ restoreFocus: false, immediate: true });
      window.MVPWorkspace?.close();
      const preservedHistoryState = { ...history.state };
      window.MVPVersions?.setView('latest-oct-28', { replace: true, dispatch: false });
      history.replaceState(preservedHistoryState, '', location.href);
      currentView = 'latest-oct-28';
      currentStateKey = 'latest-oct-28';
      ui.messages.dataset.view = currentView;
      document.body.classList.remove('replies-open');
      syncReplyPopup(false);
      closeRepliesButton.hidden = true;
      closeMenu();
      const welcome = makeMessage('assistant', "Hi, I'm your Owl. Ask me to look something up, draft something, or keep an eye on something for you.");
      welcome.classList.add('fresh-chat-welcome');
      window.CleanUpReplyPattern?.completeChunks(welcome);
      ui.messages.replaceChildren(welcome);
      ui['chat-scroll'].querySelectorAll('.conversation > .new-divider, .conversation > .date-stamp').forEach(node => { node.hidden = true; });
      ui['message-input'].value = '';
      ui['message-input'].setAttribute('aria-label', messageLabel);
      ui['message-send'].setAttribute('aria-label', 'Send message');
      if (ui['attachment-input']) ui['attachment-input'].value = '';
      attachmentNames = [];
      attachmentFiles = [];
      listening = false;
      ui['mic-button']?.classList.remove('is-listening');
      ui['mic-button']?.setAttribute('aria-pressed', 'false');
      ui['mic-button']?.setAttribute('aria-label', 'Dictate a message');
      renderAttachments();
      autosize(ui['message-input']);
      updateSendButtons();
      setSidebarOpen(false);
      ui['chat-scroll'].scrollTop = 0;
      expandAgentHeader();
      bubblePlayback?.enter(welcome);
      scrollToBottom(ui['chat-scroll'], { force: true });
      ui['message-input'].focus({ preventScroll: true });
      document.title = 'clean up · New Chat';
      announce('New conversation started.');
      window.dispatchEvent(new Event('clean-up-thread-state'));
    }

    ui['message-form']?.addEventListener('submit', sendMain);
    ui['message-input']?.addEventListener('input', () => {
      autosize(ui['message-input']);
      updateSendButtons();
    });
    ui['message-input']?.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        sendMain();
      }
    });

    ui['attach-button']?.addEventListener('click', () => ui['attachment-input']?.click());
    ui['attachment-input']?.addEventListener('change', (event) => {
      const selectedFiles = Array.from(event.target.files || []);
      attachmentFiles.push(...selectedFiles);
      attachmentNames.push(...selectedFiles.map(file => file.name));
      event.target.value = '';
      renderAttachments();
      updateSendButtons();
      ui['message-input']?.focus();
    });

    ui['thinking-button']?.setAttribute('aria-expanded', 'false');
    ui['thinking-button']?.setAttribute('aria-controls', 'thinking-menu');
    ui['thinking-button']?.addEventListener('click', () => {
      if (!ui['thinking-menu']) return;
      const open = ui['thinking-menu'].hidden;
      ui['thinking-menu'].hidden = !open;
      ui['thinking-button'].setAttribute('aria-expanded', String(open));
      if (open) ui['thinking-menu'].querySelector('[data-mode]')?.focus();
    });
    ui['thinking-menu']?.querySelectorAll('[data-mode]').forEach((option) => {
      option.addEventListener('click', () => {
        mode = option.dataset.mode.toLowerCase() === 'fast' ? 'Fast' : 'Thinking';
        const button = ui['thinking-button'];
        const label = button?.querySelector('[data-mode-label], .mode-label, .thinking-label, span');
        if (label) label.textContent = mode;
        else if (button) {
          const textNode = [...button.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
          if (textNode) textNode.textContent = ` ${mode} `;
          else {
            const span = document.createElement('span');
            span.dataset.modeLabel = '';
            span.textContent = mode;
            button.append(span);
          }
        }
        button?.setAttribute('aria-label', `Response mode: ${mode}`);
        ui['thinking-menu'].querySelectorAll('[data-mode]').forEach((item) => {
          const selected = item === option;
          item.classList.toggle('is-active', selected);
          item.setAttribute('aria-checked', String(selected));
        });
        closeMenu();
        button?.focus();
      });
    });
    ui['thinking-menu']?.addEventListener('keydown', (event) => {
      const options = [...ui['thinking-menu'].querySelectorAll('[data-mode]')];
      const current = options.indexOf(document.activeElement);
      let next = current;
      if (event.key === 'ArrowDown') next = (current + 1) % options.length;
      else if (event.key === 'ArrowUp') next = (current - 1 + options.length) % options.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = options.length - 1;
      else return;
      event.preventDefault();
      options[next]?.focus();
    });

    ui['mic-button']?.setAttribute('aria-pressed', 'false');
    ui['mic-button']?.addEventListener('click', () => {
      listening = !listening;
      syncListening();
      announce(listening ? 'Listening preview — no audio is being recorded.' : 'Microphone preview stopped.');
    });

    ui['sidebar-toggle']?.setAttribute('aria-controls', 'sidebar');
    ui['sidebar-toggle']?.addEventListener('click', () => {
      if (mobile.matches) setSidebarOpen(!sidebarOpen, true);
      else {
        setDesktopCollapsed(!document.body.classList.contains('sidebar-collapsed'));
      }
    });
    ui['sidebar-close']?.addEventListener('click', () => {
      if (mobile.matches) setSidebarOpen(!sidebarOpen, true);
      else setDesktopCollapsed(!document.body.classList.contains('sidebar-collapsed'));
    });
    ui['sidebar-backdrop']?.addEventListener('click', () => setSidebarOpen(false, true));
    ui.sidebar?.querySelectorAll('[data-nav]').forEach((item) => {
      item.addEventListener('click', (event) => {
        event.preventDefault();
        const name = item.dataset.nav || item.textContent.trim();
        const normalized = name.toLowerCase().replace(/[^a-z]/g, '');
        if (normalized === 'new' || normalized === 'newchat' || normalized === 'newconversation') resetConversation();
        else if (normalized === 'owls' || normalized === 'owl') {
          const returningFromThread = isReplyView();
          if (returningFromThread) closeReplies({ replace: true, restoreFocus: false });
          setSidebarOpen(false);
          if (!returningFromThread) scrollToBottom(ui['chat-scroll'], { force: true });
          ui['message-input']?.focus();
        } else announce(`${item.textContent.trim() || name} is outside this preview.`);
      });
    });
    ui.sidebar?.querySelectorAll('[data-recent]').forEach((item) => {
      item.addEventListener('click', (event) => {
        event.preventDefault();
        const label = item.dataset.recent || item.textContent.trim();
        if (ui['message-input']) ui['message-input'].value = label;
        autosize(ui['message-input']);
        updateSendButtons();
        setSidebarOpen(false);
        ui['message-input']?.focus();
      });
    });

    const recentSearch = byId('recent-search-button');
    if (recentSearch) {
      const filter = document.createElement('input');
      filter.type = 'search';
      filter.className = 'recent-filter';
      filter.id = 'recent-filter';
      filter.placeholder = 'Search recent chats';
      filter.setAttribute('aria-label', 'Search recent chats');
      filter.hidden = true;
      recentSearch.closest('h2').after(filter);
      recentSearch.setAttribute('aria-controls', 'recent-filter');
      recentSearch.setAttribute('aria-expanded', 'false');
      recentSearch.addEventListener('click', () => {
        const compact = ui.sidebar.classList.contains('is-compact');
        if (compact) {
          if (mobile.matches) setSidebarOpen(true);
          else setDesktopCollapsed(false);
        }
        filter.hidden = compact ? false : !filter.hidden;
        recentSearch.setAttribute('aria-expanded', String(!filter.hidden));
        if (!filter.hidden) filter.focus();
        else {
          filter.value = '';
          filter.dispatchEvent(new Event('input'));
        }
      });
      filter.addEventListener('input', () => {
        ui.sidebar.querySelectorAll('[data-recent]').forEach(item => {
          item.hidden = !item.textContent.toLowerCase().includes(filter.value.toLowerCase());
        });
      });
      filter.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          recentSearch.click();
          recentSearch.focus();
        }
      });
    }

    document.addEventListener('click', (event) => {
      if (!ui['thinking-menu']?.contains(event.target) && !ui['thinking-button']?.contains(event.target)) closeMenu();
    });
    document.addEventListener('keydown', (event) => {
      if (window.MVPWorkspace?.isOpen()) return;
      if (!isReplyView() && (event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'b' &&
          !event.target.closest('input, textarea, [contenteditable="true"]')) {
        event.preventDefault();
        if (mobile.matches) setSidebarOpen(!sidebarOpen, true);
        else {
          setDesktopCollapsed(!document.body.classList.contains('sidebar-collapsed'));
          ui['sidebar-close']?.focus({ preventScroll: true });
        }
        return;
      }
      if (event.key === 'Escape') {
        if (document.querySelector('.prototype-versions [aria-haspopup="menu"][aria-expanded="true"]')) return;
        if (ui['thinking-menu'] && !ui['thinking-menu'].hidden) {
          closeMenu();
          ui['thinking-button']?.focus();
        } else if (sidebarOpen) setSidebarOpen(false, true);
        else if (isReplyView()) { event.preventDefault(); closeReplies(); }
      }
      if (event.key === 'Tab' && mobile.matches && sidebarOpen && ui.sidebar) {
        const focusable = [...ui.sidebar.querySelectorAll('button:not([disabled]), a[href], input, [tabindex="0"]')].filter((node) => node.getClientRects().length);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!focusable.includes(document.activeElement)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        } else if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
      if (event.key === 'Tab' && isReplyView()) {
        const focusable = [...mainPane.querySelectorAll('button:not([disabled]), a[href], input, textarea, [tabindex="0"]')]
          .filter(node => !node.closest('[inert], [hidden]') && node.getClientRects().length);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!focusable.includes(document.activeElement) || (event.shiftKey && document.activeElement === first)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    });
    window.addEventListener('mvp-workspace-open', () => { closeMenu(); setSidebarOpen(false); });
    mobile.addEventListener('change', syncSidebar);
    document.querySelectorAll('.message-source').forEach(registerSource);
    renderAttachments();
    autosize(ui['message-input']);
    updateSendButtons();
    syncSidebar();
    window.addEventListener('mvp-view-change', event => renderView(event.detail.view, event.detail.label));
    window.addEventListener('mvp-bubble-format-change', () => {
      const requestedView = new URL(location.href).searchParams.get('view');
      // Main-version navigation has its own event; format changes keep the current screen.
      if (replyBase() === 'multiple-bubbles' && requestedView === 'multiple-bubbles') {
        renderView('multiple-bubbles', window.MVPViews['multiple-bubbles'].label);
      } else syncReplyLinks();
    });
    window.addEventListener('popstate', () => {
      closingHistory = false;
      const requested = new URL(location.href).searchParams.get('view')?.trim().replace(/[\s,]+$/, '');
      const options = window.MVPVersions?.views || [];
      const view = options.find(option => option.view === requested) || options[0];
      if (view) renderView(view.view, view.label);
    });
    const initialView = window.MVPVersions?.getCurrent();
    if (initialView) renderView(initialView.view, initialView.label);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
