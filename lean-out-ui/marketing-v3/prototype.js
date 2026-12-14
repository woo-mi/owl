/* Local-only interactions for the Lean-out UI prototype. */
(() => {
  'use strict';

  function start() {
    const introPreview = new URL(location.href).searchParams.get('introPreview') === '1';
    if (introPreview) document.body.inert = true;
    const byId = (id) => document.getElementById(id);
    const ui = Object.fromEntries([
      'chat-scroll', 'messages', 'message-form', 'message-input', 'message-send',
      'attach-button', 'attachment-input', 'attachments', 'thinking-button',
      'thinking-menu', 'mic-button', 'sidebar-toggle', 'sidebar-backdrop',
      'sidebar', 'sidebar-close', 'toast',
    ].map((id) => [id, byId(id)]));
    const sources = new Map();
    const mobile = window.matchMedia('(max-width: 900px)');
    const sidebarShortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘B' : 'Ctrl+B';
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const bubblePlayback = window.MVPBubblePlayback.create({
      messages: ui.messages, scroll: ui['chat-scroll'], reducedMotion,
      initiallyPaused: introPreview,
      showControls: false,
      onComplete: schedulePrefill,
      onReplay: () => resetConversation({ replay: true })
    });
    let attachmentNames = [];
    let working = false;
    let workGeneration = 0;
    let sourceSequence = 0;
    let toastTimer;
    let mode = 'Thinking';
    let listening = false;
    let sidebarOpen = false;
    let currentView = 'text-only';
    let currentStateKey = 'text-only';
    const viewStates = new Map();
    let prefillPending = Boolean(ui['message-input'].dataset.prefill);
    let prefillReady = false;
    let automaticConversation = true;
    const previewTurns = introPreview && Array.isArray(window.OwlIntroPreviewTurns) ? window.OwlIntroPreviewTurns : [];
    const marketingContent = introPreview ? null : window.OwlMarketingContent;
    let awaitingBuildConfirmation = false;
    let previewTurnIndex = 0;
    const followUp = 'Thanks. Anything left to do on that pull request?';
    const followUpResponse = "it's checks are green; it is waiting on review.";
    function cancelPrefill() {
      prefillPending = false;
      automaticConversation = false;
      if (!working) bubblePlayback.finish();
    }
    function queueDraft(text, delay) {
      bubblePlayback.hold();
      bubblePlayback.wait(() => {
        if (!automaticConversation || currentView !== 'latest-oct-28' || ui['message-input'].value || attachmentNames.length) {
          cancelPrefill();
          return;
        }
        ui['message-input'].value = text;
        autosize(ui['message-input']);
        updateSendButtons();
        bubblePlayback.wait(() => {
          if (automaticConversation && currentView === 'latest-oct-28' && ui['message-input'].value === text) sendMain(undefined, { automatic: true });
          else cancelPrefill();
        }, 1200);
      }, delay);
    }
    function schedulePrefill() {
      if (!prefillReady || !prefillPending || currentView !== 'latest-oct-28' || ui.messages.dataset.playback === 'playing') return;
      prefillPending = false;
      // Give the completed welcome message a brief reading pause.
      queueDraft(ui['message-input'].dataset.prefill, 700);
    }
    const replyViews = Object.freeze({
      'text-furling': 'clicked-replies',
      'multiple-bubbles': 'multiple-bubbles-replies',
      'full-screen-workspace': 'full-screen-workspace-replies',
      'latest-oct-27': 'latest-oct-27-replies',
      'latest-oct-28': 'latest-oct-28-replies'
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
      // Separate thresholds prevent flicker near the top of the conversation.
      const threshold = agentProfile.classList.contains('is-compact') ? 8 : 48;
      // Onboarding keeps the owl above its name throughout the conversation.
      const compact = !introPreview && !working && headerScrolling && !ui.messages.classList.contains('is-animation-paused') &&
        !isReplyView() && replyBase() === 'latest-oct-28' && ui['chat-scroll'].scrollTop > threshold;
      agentProfile.classList.toggle('is-compact', compact);
      agentHeader?.classList.toggle('is-compact', compact);
    }
    function expandAgentHeader() {
      clearTimeout(headerScrollTimer);
      headerScrolling = false;
      syncAgentHeader();
    }
    ui['chat-scroll'].addEventListener('scroll', () => {
      if (ui.messages.classList.contains('is-animation-paused')) {
        expandAgentHeader();
        return;
      }
      clearTimeout(headerScrollTimer);
      headerScrolling = true;
      syncAgentHeader();
      headerScrollTimer = window.setTimeout(() => {
        // Keep the pill steady between animated messages; expand at completion.
        if (ui.messages.dataset.playback === 'playing') return;
        expandAgentHeader();
      }, HEADER_SCROLL_IDLE);
    }, { passive: true });
    ui.messages.addEventListener('animation-playback-state', expandAgentHeader);
    window.addEventListener('mvp-workspace-open', expandAgentHeader);
    window.addEventListener('animation-timeline-open', expandAgentHeader);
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
    const replyEntryToken = `replies-${Date.now()}-${Math.random()}`;

    function replyURL() {
      const url = new URL(location.href);
      url.searchParams.set('view', replyBase() || 'text-furling');
      url.searchParams.set('thread', 'revenue');
      url.hash = '';
      return url;
    }

    function syncReplyLinks() {
      ui.messages.querySelectorAll('.unfurl-reply-count, .unfurl-quoted-question').forEach(link => {
        link.href = replyURL().href;
        link.setAttribute('aria-label', link.classList.contains('unfurl-reply-count') ? 'View 2 replies' : 'Open revenue conversation and replies');
      });
    }

    function closeReplies({ replace = false } = {}) {
      if (!isReplyView()) return;
      if (!replace && history.state?.mvpRepliesEntry === replyEntryToken) {
        history.back();
        return;
      }
      const url = new URL(location.href);
      url.searchParams.delete('thread');
      url.hash = '';
      history.replaceState(null, '', url);
      const baseView = replyBase();
      renderView(baseView, window.MVPViews[baseView].label);
    }
    closeRepliesButton.addEventListener('click', () => closeReplies());
    ui.messages.addEventListener('click', event => {
      const link = event.target.closest('.unfurl-reply-count, .unfurl-quoted-question');
      if (!link || !replyViews[currentView] || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      replyOpeners.set(currentStateKey, link);
      history.pushState({ mvpRepliesEntry: replyEntryToken }, '', replyURL());
      const baseView = replyBase();
      renderView(baseView, window.MVPViews[baseView].label);
    });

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
        ui['message-send'].disabled = working || (!ui['message-input']?.value.trim() && !attachmentNames.length);
      }
    }

    function updateWorkingStatus(label, icon = label === 'Online' ? 'active' : '') {
      bubblePlayback.setStatus(working ? label : '', working ? icon : '');
      document.body.dataset.owlWorking = String(working);
      updateSendButtons();
      expandAgentHeader();
    }

    function cancelWork() {
      workGeneration++;
      awaitingBuildConfirmation = false;
      bubblePlayback.finish();
      working = false;
      updateWorkingStatus('Online');
    }

    function scrollToBottom(container, { force = false } = {}) {
      if (!container) return;
      if (container === ui['chat-scroll'] && bubblePlayback?.followLatest) {
        bubblePlayback.followLatest({ force });
        return;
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

    function sourceText(node) {
      const copy = node.querySelector('.message-copy');
      if (copy) return copy.textContent.trim();
      const clone = node.cloneNode(true);
      clone.querySelectorAll('button, .message-meta, .sr-only').forEach((element) => element.remove());
      return clone.textContent.trim();
    }

    function registerSource(node) {
      const id = node.dataset.sourceId || `report-${++sourceSequence}`;
      node.dataset.sourceId = id;
      sources.set(id, { text: sourceText(node), node });
    }

    function makeMessage(role, value, files = []) {
      const outgoing = role === 'user';
      const wrapper = document.createElement('div');
      wrapper.className = `ftux-flow reply-timeline${outgoing ? ' timeline-outgoing' : ''}`;
      wrapper.dataset.demoMessage = 'true';
      const group = document.createElement('div');
      group.className = `timeline-message timeline-stack${outgoing ? ' timeline-outgoing' : ''}`;
      group.style.setProperty('--timeline-gap', '4px');
      group.setAttribute('aria-label', `Message from ${outgoing ? 'You' : 'Owl'}`);
      const article = document.createElement('article');
      article.className = `message timeline-bubble ${outgoing ? 'user-message ftux-user-bubble' : 'assistant-message ftux-bubble'}`;
      const copy = document.createElement('p');
      copy.className = 'message-copy timeline-text';
      copy.textContent = value;
      article.append(copy);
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
      group.append(article);
      if (!outgoing) {
        const time = document.createElement('time');
        time.className = 'timeline-stamp';
        const now = new Date();
        time.dateTime = now.toISOString();
        time.textContent = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
        group.append(time);
      }
      wrapper.append(group);
      return wrapper;
    }

    function fitPreviewUserBubble(bubble) {
      if (!introPreview || !bubble?.isConnected || !bubble.getBoundingClientRect().width) return;
      const copy = bubble.querySelector('.message-copy');
      if (!copy) return;
      // Rewrap at the native fit-content/75% cap before tightening to its
      // longest actual line, rather than measuring a previously fitted width.
      bubble.style.removeProperty('width');
      const style = window.getComputedStyle(bubble);
      const horizontalInset = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth']
        .reduce((sum, key) => sum + (parseFloat(style[key]) || 0), 0);
      const borderBox = style.boxSizing === 'border-box';
      const boxWidth = parseFloat(style.width) + (borderBox ? 0 : horizontalInset);
      const scale = bubble.getBoundingClientRect().width / boxWidth;
      if (!Number.isFinite(boxWidth) || boxWidth <= 0 || !Number.isFinite(scale) || scale <= 0) return;
      const range = document.createRange();
      range.selectNodeContents(copy);
      const lineWidths = [...range.getClientRects()].map(rect => rect.width / scale).filter(width => width > 0);
      if (!lineWidths.length) return;
      // Range rects include the entrance scale; normalize it before adding
      // unchanged padding and a pixel of room for fractional font metrics.
      const fittedWidth = Math.min(boxWidth, Math.ceil(Math.max(...lineWidths) + horizontalInset + 1));
      bubble.style.width = `${borderBox ? fittedWidth : Math.max(0, fittedWidth - horizontalInset)}px`;
    }

    function refitPreviewUserBubbles() {
      ui.messages.querySelectorAll('.user-message').forEach(fitPreviewUserBubble);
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
          renderAttachments();
          updateSendButtons();
          ui['message-input']?.focus();
        });
        chip.append(label, remove);
        ui.attachments.append(chip);
      });
      ui.attachments.hidden = !attachmentNames.length;
    }

    function sendMain(event, { automatic = false } = {}) {
      event?.preventDefault();
      const value = ui['message-input']?.value.trim() || '';
      if (working || (!value && !attachmentNames.length) || !ui.messages) return;
      const previewAutomatic = introPreview && automatic;
      const previewTurn = previewAutomatic ? previewTurns[previewTurnIndex] : null;
      // A completed or absent preview script must never fall through to the
      // standalone prototype's unrelated research and pull-request dialogue.
      if (previewAutomatic && !previewTurn) { cancelPrefill(); return; }
      const confirmationTurn = Boolean(marketingContent && awaitingBuildConfirmation);
      const acceptedBuild = confirmationTurn && /^(yes|yes please)[.!]?$/i.test(value);
      if (confirmationTurn) awaitingBuildConfirmation = false;
      if (!automatic) cancelPrefill();
      bubblePlayback?.finish();
      bubblePlayback.hold();
      working = true;
      updateSendButtons();
      const generation = ++workGeneration;
      const userMessage = makeMessage('user', value, attachmentNames);
      const reactionAsset = {
        'thumbs-up': { src: 'assets/y1jENV.png', alt: 'Thumbs-up reaction' },
        eyes: { src: 'assets/a7kDVP.png', alt: 'Eyes reaction' }
      }[previewTurn?.reaction || (marketingContent ? (acceptedBuild ? 'thumbs-up' : 'eyes') : null)];
      if (reactionAsset) {
        const reaction = document.createElement('img');
        reaction.className = 'unfurl-reaction';
        reaction.src = reactionAsset.src;
        reaction.alt = reactionAsset.alt;
        reaction.hidden = true;
        userMessage.querySelector('.timeline-bubble').append(reaction);
      }
      ui.messages.append(userMessage);
      fitPreviewUserBubble(userMessage.querySelector('.user-message'));
      const animateMessages = replyBase() === 'latest-oct-28';
      if (animateMessages) {
        bubblePlayback?.enter(userMessage);
        if (reactionAsset) bubblePlayback.react(userMessage, { delay: 850 });
      }
      attachmentNames = [];
      renderAttachments();
      ui['message-input'].value = '';
      autosize(ui['message-input']);
      if (!introPreview && !document.querySelector('.prototype-versions [aria-haspopup="menu"][aria-expanded="true"]')) ui['message-input'].focus();
      scrollToBottom(ui['chat-scroll'], { force:true });
      const sentFromState = currentStateKey;
      const isFollowUp = value === followUp;
      const steps = confirmationTurn ? (acceptedBuild ? marketingContent.buildSteps : []) : previewTurn ? previewTurn.steps : marketingContent ? marketingContent.steps : isFollowUp
        ? [
          { label: 'Working', icon: 'working' },
          { label: 'Checking pull request', icon: 'github' },
          { label: 'Checking CI results', icon: 'github' },
          { label: 'Reviewing approvals', icon: 'github' }
        ]
        : [
          { label: 'Working', icon: 'working' },
          { label: 'Searching examples', icon: 'globe' },
          { label: 'Reviewing Notion', icon: 'notion' },
          { label: 'Searching official ...', icon: 'globe' },
          { label: 'Gathering Github ...', icon: 'github' }
        ];
      const response = previewTurn ? previewTurn.answer : marketingContent ? marketingContent.answers[0] : isFollowUp ? followUpResponse : "Owls' opening promises end-to-end ownership; your latest open PR saves oversized MCP results; other assistants show live research steps as they work.";
      let step = 0;
      let responseTimestamp = null;
      function appendResponse(message, source = true) {
        // Consecutive Owl bubbles in one response share the final timestamp.
        if (marketingContent) {
          const timestamp = message.querySelector('.timeline-stamp');
          if (timestamp) {
            responseTimestamp?.remove();
            responseTimestamp = timestamp;
          }
        }
        if (source) message.classList.add('message-source');
        if (currentStateKey === sentFromState) {
          ui.messages.append(message);
          if (animateMessages) bubblePlayback?.enter(message);
          if (source) registerSource(message);
          scrollToBottom(ui['chat-scroll']);
        } else {
          viewStates.get(sentFromState)?.nodes.push(message);
        }
      }
      function completeResponse() {
        working = false;
        updateWorkingStatus('Online');
        if (previewTurn) {
          previewTurnIndex += 1;
          const nextTurn = previewTurns[previewTurnIndex];
          if (automaticConversation && nextTurn) queueDraft(nextTurn.question, 1600);
          else bubblePlayback.wait(() => bubblePlayback.finish(), 700);
        } else if (!marketingContent && automatic && automaticConversation && !isFollowUp) queueDraft(followUp, 1600);
        else bubblePlayback.wait(() => bubblePlayback.finish(), 700);
      }
      function appendForecastContent(index = 1) {
        if (generation !== workGeneration) return;
        if (index < marketingContent.answers.length) {
          bubblePlayback.showTyping();
          scrollToBottom(ui['chat-scroll']);
          bubblePlayback.wait(() => {
            if (generation !== workGeneration) return;
            bubblePlayback.hideTyping();
            appendResponse(makeMessage('assistant', marketingContent.answers[index]));
            bubblePlayback.wait(() => appendForecastContent(index + 1), 700);
          }, bubblePlayback.replyDelay);
        } else {
          awaitingBuildConfirmation = true;
          working = false;
          updateWorkingStatus('Online');
          if (automatic && automaticConversation) queueDraft(marketingContent.confirmationReply, 1300);
          else bubblePlayback.wait(() => bubblePlayback.finish(), 700);
        }
      }
      function advance() {
        if (generation !== workGeneration) return;
        if (step < steps.length) {
          const status = steps[step++];
          updateWorkingStatus(status.label, status.icon);
          bubblePlayback.wait(advance, status.duration ?? 1500);
          return;
        }
        bubblePlayback.hideTyping();
        if (confirmationTurn) {
          if (acceptedBuild) appendResponse(marketingContent.createCard(), false);
          else appendResponse(makeMessage('assistant', marketingContent.declinedReply));
          completeResponse();
          return;
        }
        appendResponse(makeMessage('assistant', response));
        if (marketingContent) bubblePlayback.wait(() => appendForecastContent(), 700);
        else completeResponse();
      }
      function startWork() {
        if (generation !== workGeneration) return;
        bubblePlayback.showTyping();
        advance();
        scrollToBottom(ui['chat-scroll']);
      }
      // Let the reaction arrive (850ms), settle (650ms), and rest (200ms)
      // before typing starts. The shared clock also pauses and cancels this gap.
      if (reactionAsset && animateMessages) bubblePlayback.wait(startWork, 1700);
      else startWork();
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
        ui.sidebar.inert = false;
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
      document.querySelectorAll('.prototype-versions, #animation-version-picker').forEach(versions => {
        versions.inert = sidebarOpen;
      });
      syncSidebarButton();
      if (focus) ui['sidebar-close']?.focus();
    }

    function setDesktopCollapsed(collapsed) {
      document.body.classList.toggle('sidebar-collapsed', collapsed);
      ui.sidebar?.classList.toggle('is-collapsed', collapsed);
      ui.sidebar.inert = false;
      ui.sidebar.removeAttribute('aria-hidden');
      syncSidebarButton();
    }

    function syncSidebar() {
      setSidebarOpen(false);
      if (mobile.matches) setDesktopCollapsed(false);
      syncSidebarButton();
    }

    function renderView(view, label) {
      const nextView = replyViews[view] && !window.AnimationTimeline && new URL(location.href).searchParams.get('thread') === 'revenue'
        ? replyViews[view] : view;
      const presentation = viewPresentation(nextView);
      if (presentation.key === currentStateKey) {
        syncReplyLinks();
        syncAgentHeader();
        return;
      }
      const leavingReplies = isReplyView();
      const definition = window.MVPViews?.[nextView];
      if (view !== 'text-only' && !definition) return;
      cancelWork();
      closeMenu();
      viewStates.set(currentStateKey, {
        nodes: [...ui.messages.childNodes],
        scrollTop: ui['chat-scroll'].scrollTop,
        draft: ui['message-input'].value,
        attachments: [...attachmentNames]
      });
      const previous = viewStates.get(presentation.key);
      if (previous) ui.messages.replaceChildren(...previous.nodes);
      else ui.messages.innerHTML = presentation.html;
      currentView = nextView;
      currentStateKey = presentation.key;
      ui.messages.dataset.view = nextView;
      const repliesOpen = isReplyView(nextView);
      document.body.classList.toggle('replies-open', repliesOpen);
      closeRepliesButton.hidden = !repliesOpen;
      ui['message-input'].setAttribute('aria-label', repliesOpen ? 'Message in revenue replies' : 'Message');
      syncReplyLinks();
      sources.clear();
      ui.messages.querySelectorAll('.message-source').forEach(registerSource);
      ui['message-input'].value = previous?.draft ?? '';
      attachmentNames = previous?.attachments || [];
      renderAttachments();
      autosize(ui['message-input']);
      updateSendButtons();
      ui['chat-scroll'].scrollTop = previous?.scrollTop || 0;
      syncAgentHeader();
      document.title = `Owl · Marketing V3 · ${repliesOpen ? 'Clicked replies' : label || definition?.label || 'Welcome'}`;
      if (!previous && nextView === 'latest-oct-28') {
        if (!location.hash) bubblePlayback?.play();
        schedulePrefill();
      }
      if (repliesOpen) closeRepliesButton.focus({ preventScroll: true });
      else if (leavingReplies && replyViews[view]) {
        const replyOpener = replyOpeners.get(currentStateKey);
        (replyOpener?.isConnected ? replyOpener : ui.messages.querySelector('.unfurl-reply-count'))?.focus({ preventScroll: true });
      }
    }

    function resetConversation({ replay = false } = {}) {
      cancelPrefill();
      bubblePlayback?.finish();
      cancelWork();
      ui.messages?.querySelectorAll('[data-demo-message]').forEach((message) => {
        sources.delete(message.dataset.sourceId);
        message.remove();
      });
      if (ui['message-input']) ui['message-input'].value = '';
      attachmentNames = [];
      previewTurnIndex = 0;
      awaitingBuildConfirmation = false;
      renderAttachments();
      autosize(ui['message-input']);
      updateSendButtons();
      setSidebarOpen(false);
      if (!introPreview) ui['message-input']?.focus();
      if (replay) {
        automaticConversation = true;
        prefillPending = Boolean(ui['message-input']?.dataset.prefill);
        bubblePlayback.play();
        schedulePrefill();
      } else announce('New conversation started.');
    }

    ui['message-form']?.addEventListener('submit', sendMain);
    ui['message-input']?.addEventListener('input', () => {
      cancelPrefill();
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
      attachmentNames.push(...Array.from(event.target.files || [], (file) => file.name));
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
      ui['mic-button'].classList.toggle('is-listening', listening);
      ui['mic-button'].setAttribute('aria-pressed', String(listening));
      ui['mic-button'].setAttribute('aria-label', listening ? 'Stop microphone preview' : 'Start microphone preview');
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
          setSidebarOpen(false);
          scrollToBottom(ui['chat-scroll']);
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
      if (introPreview) return;
      if (window.MVPWorkspace?.isOpen()) return;
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'b' &&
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
        else if (isReplyView()) closeReplies();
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
      const requested = new URL(location.href).searchParams.get('view')?.trim().replace(/[\s,]+$/, '');
      const options = window.MVPVersions?.views || [];
      const view = options.find(option => option.view === requested) || options[0];
      if (view) renderView(view.view, view.label);
    });
    const initialView = window.MVPVersions?.getCurrent();
    if (initialView) renderView(initialView.view, initialView.label);
    // play() emits an initial finish event; arm only after rendering starts it.
    prefillReady = true;
    schedulePrefill();

    if (introPreview) {
      let previousWidth = 0;
      const previewWidthObserver = new ResizeObserver(([entry]) => {
        const width = entry.contentRect.width;
        if (!width || width === previousWidth) return;
        previousWidth = width;
        refitPreviewUserBubbles();
      });
      previewWidthObserver.observe(ui['chat-scroll']);
      document.fonts?.ready.then(refitPreviewUserBubbles);
    }

    if (introPreview && window.parent !== window) {
      const reportPreviewState = (type = 'owl-intro-preview:state') => {
        window.parent.postMessage({ type, ...bubblePlayback.getState() }, location.origin);
      };
      let reportPending = false;
      const schedulePreviewReport = () => {
        if (reportPending) return;
        reportPending = true;
        queueMicrotask(() => {
          reportPending = false;
          reportPreviewState();
        });
      };
      ui.messages.addEventListener('animation-playback-state', schedulePreviewReport);
      window.addEventListener('message', (event) => {
        if (event.source !== window.parent || event.origin !== location.origin ||
            event.data?.type !== 'owl-intro-preview:command') return;
        switch (event.data.action) {
          case 'pause': bubblePlayback.setPaused(true); break;
          case 'resume': bubblePlayback.setPaused(false); break;
          case 'replay':
            // Reset the complete prototype, including generated turns and draft.
            resetConversation({ replay: true });
            bubblePlayback.setPaused(false);
            break;
          case 'state': break;
          default: return;
        }
        schedulePreviewReport();
      });
      reportPreviewState('owl-intro-preview:ready');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
