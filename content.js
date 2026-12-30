/*
 * LinkedIn Easy Apply - Full Resume Filenames & Aligned Buttons
 * No permissions, external requests, or modifications to application data.
 * Uses the filename and resume-selection radio to identify cards, including
 * newly uploaded resumes which may not have a download button.
 * This script only changes presentation, never application data or selection.
 */
(() => {
  "use strict";

  const DIALOG_SELECTOR = 'dialog[data-testid="dialog"]';
  const DOWNLOAD_SELECTOR = 'a[href*="/ambry/"]';
  const FILE_EXTENSION = /\.(?:pdf|docx?)$/i;
  const STYLE_ID = "li-easy-apply-resume-layout-css";

  const css = `
    /* Easy Apply: semantic and geometry-based, not LinkedIn class-based. */
    [data-li-auto-card] {
      display: flex !important;
      align-items: center !important;
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      box-sizing: border-box !important;
    }
    [data-li-auto-width] {
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      box-sizing: border-box !important;
    }
    [data-li-auto-main] {
      display: flex !important;
      align-items: center !important;
      flex: 1 1 auto !important;
      min-width: 0 !important;
      max-width: none !important;
    }
    [data-li-auto-control] {
      margin-left: auto !important;
      flex: 0 0 auto !important;
    }
    [data-li-auto-download] {
      margin-left: auto !important;
      margin-right: 12px !important;
      flex: 0 0 auto !important;
    }
    [data-li-auto-name] {
      display: block !important;
      width: 100% !important;
      min-width: 0 !important;
      max-width: 100% !important;
      white-space: nowrap !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      text-overflow: clip !important;
      overflow-wrap: normal !important;
      word-break: normal !important;
      -webkit-line-clamp: unset !important;
      scrollbar-width: none !important;
    }
    [data-li-auto-name]::-webkit-scrollbar {
      display: none !important;
    }
    [data-li-auto-name-wrap] {
      min-width: 0 !important;
      max-width: 100% !important;
      overflow: visible !important;
      -webkit-line-clamp: unset !important;
    }
    [data-li-auto-name-line] {
      display: block !important;
      min-width: 0 !important;
      max-width: 100% !important;
      overflow: visible !important;
      -webkit-line-clamp: unset !important;
    }

    /* Saved resumes: "Resumes and application data" dialog on /jobs/. */
    [data-li-settings-dialog] {
      width: min(1000px, calc(100vw - 48px)) !important;
      max-width: calc(100vw - 48px) !important;
      box-sizing: border-box !important;
    }
    [data-li-settings-stretch] {
      width: 100% !important;
      max-width: none !important;
      min-width: 0 !important;
      box-sizing: border-box !important;
    }
    [data-li-settings-card] {
      display: flex !important;
      align-items: center !important;
      width: 100% !important;
      max-width: 100% !important;
      box-sizing: border-box !important;
    }
    [data-li-settings-main] {
      flex: 1 1 auto !important;
      min-width: 0 !important;
      max-width: none !important;
    }
    [data-li-settings-fileinfo] {
      min-width: 0 !important;
      max-width: none !important;
      overflow: visible !important;
      -webkit-line-clamp: unset !important;
    }
    [data-li-settings-name] {
      display: block !important;
      white-space: nowrap !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      text-overflow: clip !important;
      overflow-wrap: normal !important;
      word-break: normal !important;
      max-width: 100% !important;
      -webkit-line-clamp: unset !important;
    }
    [data-li-settings-menu] {
      margin-left: auto !important;
      flex: 0 0 auto !important;
    }

    [data-li-settings-dialog].job-seeking-preferences-index__modal
    [data-li-settings-card] {
      gap: 0 !important;
    }
    [data-li-settings-dialog].job-seeking-preferences-index__modal
    [data-li-settings-main] {
      width: auto !important;
      flex: 1 1 auto !important;
      min-width: 0 !important;
    }
    [data-li-settings-dialog].job-seeking-preferences-index__modal
    [data-li-settings-name] {
      width: 100% !important;
      max-width: 100% !important;
      white-space: nowrap !important;
      text-overflow: clip !important;
      overflow-x: auto !important;
    }
  `;

  function ensureStyles(root = document) {
    // Styles in document.head do not cross Shadow DOM boundaries.
    // LinkedIn's interop-outlet hosts its older Jobs preferences in an
    // OPEN shadow root. Each root therefore needs its own stylesheet.
    let style = root.querySelector("#" + STYLE_ID);
    if (!style) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      const target = root.nodeType === 11
        ? root : (document.head || document.documentElement);
      target.appendChild(style);
    }
    // Updating an existing sheet also prevents stale styles after extension reload.
    if (style.textContent !== css) style.textContent = css;
  }

  // Adaptive Easy Apply detection.
  // It relies on visible filename text, accessible selection controls, and
  // measured layout relationships instead of LinkedIn's generated class names.
  const SELECTION_SELECTOR =
    'input[type="radio"], [role="radio"], [aria-checked], [aria-selected="true"], ' +
    'button[aria-label*="select" i], [role="button"][aria-label*="select" i], ' +
    'button[title*="select" i]';
  const MODAL_SELECTOR =
    'dialog[open], [role="dialog"], [aria-modal="true"], [data-testid="dialog"]';
  const DOWNLOAD_CANDIDATE_SELECTOR =
    'a[href*="/ambry/"], a[download], button[aria-label*="download" i], ' +
    '[role="button"][aria-label*="download" i], [title*="download" i]';

  function isVisibleElement(element) {
    if (!element || !element.isConnected || !element.getClientRects().length) return false;
    const style = window.getComputedStyle(element);
    return style.display !== "none" && style.visibility !== "hidden";
  }

  function filenameFromValue(value) {
    const text = String(value || "").replace(/\u00a0/g, " ").trim();
    if (!text || text.length > 320 ||
        /^(?:show options for|download|select|choose)\b/i.test(text)) return null;

    const match = text.match(/(?:^|[\s:])([^/\\\r\n]{1,260}\.(?:pdf|docx?))\s*$/i);
    if (!match) return null;

    let name = match[1].trim();
    name = name.replace(/^PDF\s+/i, "");
    name = name.replace(/^(?:(?:resume|file|document)\s*[:\-]\s*)/i, "");
    if (name.length < 8 || name.length > 260 ||
        /^(?:show options for|download|select|choose)\b/i.test(name)) return null;
    return name;
  }

  function directText(element) {
    return Array.from(element.childNodes)
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.nodeValue || "")
      .join(" ")
      .trim();
  }

  function filenameForElement(element) {
    const candidates = [
      directText(element),
      element.getAttribute("title"),
      element.getAttribute("aria-label"),
      element.textContent
    ];
    for (const candidate of candidates) {
      const name = filenameFromValue(candidate);
      if (name) return name;
    }
    return null;
  }

  function findFilenameElements(root) {
    const found = [];
    for (const element of root.querySelectorAll("*")) {
      if (!isVisibleElement(element) ||
          element.matches(SELECTION_SELECTOR) ||
          element.closest('a[href*="/ambry/"]')) continue;

      const name = filenameForElement(element);
      if (!name) continue;

      // Prefer the deepest element that actually owns the filename.
      const duplicateChild = Array.from(element.children).some((child) =>
        filenameForElement(child) === name
      );
      if (duplicateChild) continue;

      found.push({ element, name });
    }
    return found;
  }

  function selectionControls(container) {
    const candidates = Array.from(container.querySelectorAll(SELECTION_SELECTOR))
      .filter((element) => {
        if (isVisibleElement(element)) return true;
        // Native radio inputs can be visually hidden while their label remains visible.
        return element.matches('input[type="radio"]') &&
          isVisibleElement(element.parentElement);
      });

    // Avoid counting a native input twice when it is wrapped by an ARIA radio.
    return candidates.filter((element) =>
      !candidates.some((other) => other !== element && other.contains(element))
    );
  }

  function hasResumeContext(element) {
    const text = element.innerText || element.textContent || "";
    return /\bresume\b/i.test(text);
  }

  function findPickerScope(filenameElement, root) {
    const semanticModal = filenameElement.closest(MODAL_SELECTOR);
    if (semanticModal && isVisibleElement(semanticModal) &&
        hasResumeContext(semanticModal)) return semanticModal;

    // Fallback for a redesigned modal that drops dialog roles: locate the
    // smallest visible ancestor that contains the Resume heading, filenames,
    // and selection controls.
    for (let element = filenameElement.parentElement;
         element && element !== root;
         element = element.parentElement) {
      if (!isVisibleElement(element) || !hasResumeContext(element)) continue;

      const names = findFilenameElements(element);
      const controls = selectionControls(element);
      const rect = element.getBoundingClientRect();
      if (names.length && controls.length &&
          rect.width >= 280 && rect.height >= 100) return element;
    }
    return null;
  }

  function directChildBranch(ancestor, descendant) {
    let branch = descendant;
    while (branch && branch.parentElement !== ancestor) {
      branch = branch.parentElement;
    }
    return branch && branch.parentElement === ancestor ? branch : null;
  }

  function findCardForFilename(entry, scope) {
    let fallback = null;
    for (let element = entry.element.parentElement;
         element && element !== scope;
         element = element.parentElement) {
      if (!isVisibleElement(element)) continue;

      const names = findFilenameElements(element);
      const controls = selectionControls(element);
      if (names.length > 1 || controls.length > 1) break;

      if (names.length !== 1 || names[0].element !== entry.element ||
          controls.length !== 1) continue;

      const rect = element.getBoundingClientRect();
      if (rect.width < 160 || rect.height < 35 || rect.height > 220) continue;

      const nameBranch = directChildBranch(element, entry.element);
      const controlBranch = directChildBranch(element, controls[0]);
      const result = {
        card: element,
        control: controls[0],
        nameBranch,
        controlBranch
      };
      fallback = result;

      // Prefer the row where the filename and radio occupy separate columns.
      if (nameBranch && controlBranch && nameBranch !== controlBranch) return result;
    }
    return fallback;
  }

  function markAttribute(element, name) {
    if (element && !element.hasAttribute(name)) element.setAttribute(name, "");
  }

  function applyAdaptiveCard(entry, result, scope) {
    const { card, control, nameBranch, controlBranch } = result;
    markAttribute(card, "data-li-auto-card");
    markAttribute(entry.element, "data-li-auto-name");
    markAttribute(entry.element.parentElement, "data-li-auto-name-line");
    if (entry.element.getAttribute("title") !== entry.name) {
      entry.element.setAttribute("title", entry.name);
    }

    if (nameBranch && nameBranch !== controlBranch) {
      markAttribute(nameBranch, "data-li-auto-main");
    }
    if (controlBranch && controlBranch !== nameBranch) {
      markAttribute(controlBranch, "data-li-auto-control");
    } else {
      markAttribute(control, "data-li-auto-control");
    }

    for (const parent of entry.element.parentElement
      ? [entry.element.parentElement] : []) {
      markAttribute(parent, "data-li-auto-name-wrap");
    }
    for (let parent = entry.element.parentElement;
         parent && parent !== card;
         parent = parent.parentElement) {
      markAttribute(parent, "data-li-auto-name-wrap");
    }

    // Download controls are optional for newly uploaded resumes.
    for (const download of card.querySelectorAll(DOWNLOAD_CANDIDATE_SELECTOR)) {
      markAttribute(download, "data-li-auto-download");
    }

    // Expand the card and only those ancestors that are actually narrower
    // than their parent. Stop at the picker boundary, never widen the page.
    let element = card;
    for (let depth = 0; element && element !== scope && depth < 10; depth++) {
      const parent = element.parentElement;
      const currentWidth = element.getBoundingClientRect().width;
      const parentWidth = parent ? parent.getBoundingClientRect().width : currentWidth;
      const maxWidth = window.getComputedStyle(element).maxWidth;
      const constrained = parentWidth > currentWidth + 24 ||
        (maxWidth !== "none" && maxWidth !== "100%");

      if (depth === 0 || constrained) {
        markAttribute(element, "data-li-auto-width");
      }
      if (!parent || parent === scope) break;
      // Even if the card matches its immediate wrapper, that wrapper itself
      // may be the element constrained to a narrow fixed width.
      element = parent;
    }
  }

  function scanEasyApply(root = document) {
    const filenames = findFilenameElements(root);
    if (!filenames.length) return;

    const processed = new WeakSet();
    for (const entry of filenames) {
      const scope = findPickerScope(entry.element, root);
      if (!scope) continue;

      const result = findCardForFilename(entry, scope);
      if (!result || processed.has(result.card)) continue;

      ensureStyles(root);
      applyAdaptiveCard(entry, result, scope);
      processed.add(result.card);
    }
  }

  function findSettingsDialog() {
    const title = Array.from(document.querySelectorAll('h1,h2,h3,h4,[role="heading"]'))
      .find((el) => el.textContent.trim().toLowerCase() === "resumes and application data"
        && el.getClientRects().length);
    if (!title) return null;

    let dialog = title.closest('dialog, [role="dialog"], [aria-modal="true"]');
    if (!dialog) {
      // Older LinkedIn UI sometimes renders the popup without a dialog role.
      // Find the outermost visible, modal-sized ancestor instead.
      for (let element = title.parentElement; element && element !== document.body;
        element = element.parentElement) {
        const box = element.getBoundingClientRect();
        if (box.width >= 450 && box.width <= 1020 &&
            box.height >= 300 && box.height <= window.innerHeight + 60) {
          dialog = element;
        }
      }
    }
    if (!dialog || (dialog.tagName === "DIALOG" && !dialog.open)) return null;
    return { dialog, title };
  }

  function settingsFilenameNodes(dialog) {
    // A rendered ellipsis is normally CSS; the element still contains the full
    // text. Scan leaf elements to avoid treating enclosing paragraphs as names.
    return Array.from(dialog.querySelectorAll("span, p, a, div, strong, b"))
      .filter((el) => !el.children.length &&
        FILE_EXTENSION.test(el.textContent.trim()) &&
        el.textContent.trim().length > 8);
  }

  function findSettingsCard(name, dialog) {
    let card = null;
    for (let element = name.parentElement; element && element !== dialog;
      element = element.parentElement) {
      const box = element.getBoundingClientRect();
      if (box.width < 230 || box.height < 48 || box.height > 130) continue;

      // A card has one filename and a menu button; its date is optional.
      const names = settingsFilenameNodes(element);
      if (names.length !== 1 || names[0] !== name) continue;
      // Uploaded resumes may not have a "Last used on" date yet.
      const hasMenu = !!element.querySelector('button, [role="button"], [aria-haspopup]');
      if (hasMenu) card = element;
    }
    return card;
  }

  function setImportantStyle(element, property, value) {
    if (!element) return;
    if (element.style.getPropertyValue(property) !== value ||
        element.style.getPropertyPriority(property) !== "important") {
      element.style.setProperty(property, value, "important");
    }
  }

  function fixSettingsCard(name, dialog, title) {
    const card = findSettingsCard(name, dialog);
    if (!card) return;

    card.setAttribute("data-li-settings-card", "");
    name.setAttribute("data-li-settings-name", "");
    const fullName = name.textContent.trim();
    if (name.getAttribute("title") !== fullName) name.setAttribute("title", fullName);

    let textParent = name.parentElement;
    while (textParent && textParent !== card) {
      textParent.setAttribute("data-li-settings-fileinfo", "");
      textParent = textParent.parentElement;
    }

    const sections = Array.from(card.children);
    const main = sections.find((el) => el.contains(name));
    const menu = [...sections].reverse().find((el) =>
      el !== main && !!el.querySelector('button, [role="button"], [aria-haspopup]')
    ) || sections.find((el) => el !== main &&
      el.matches('button, [role="button"], [aria-haspopup]'));
    main?.setAttribute("data-li-settings-main", "");
    menu?.setAttribute("data-li-settings-menu", "");

    // LinkedIn also constrains the shared list wrapper to about 376px.
    // Widen wrappers below the dialog heading, but leave the header and
    // non-resume parts of the popup alone.
    for (let element = card.parentElement; element && element !== dialog;
      element = element.parentElement) {
      if (element.contains(title)) break;
      element.setAttribute("data-li-settings-stretch", "");
    }
  }

  function fixSettingsDialog() {
    const settings = findSettingsDialog();
    if (!settings) return;
    const { dialog, title } = settings;
    // The Artdeco dialog has accessible "Show options for *.pdf" spans;
    // generic filename detection could mistake these for the real H3 names.
    // Leave this DOM variant exclusively to fixLegacySavedResumeDialog().
    if (dialog.matches('.job-seeking-preferences-index__modal')) return;
    ensureStyles();
    dialog.setAttribute("data-li-settings-dialog", "");

    for (const name of settingsFilenameNodes(dialog)) {
      fixSettingsCard(name, dialog, title);
    }
  }


  // LinkedIn's older Jobs preferences use Artdeco/Ember markup instead of
  // the Easy Apply SDUI cards. These saved-resume filenames live in H3
  // elements, not the SPAN/P elements used by the other dialog.
  function fixLegacySavedResumeDialog(root = document) {
    const dialog = root.querySelector(
      '.job-seeking-preferences-index__modal[role="dialog"]'
    );
    if (!dialog) return;

    const cards = dialog.querySelectorAll('.jobs-resume-card__container');
    if (!cards.length) return;

    ensureStyles(root);
    dialog.setAttribute('data-li-settings-dialog', '');

    // LinkedIn's Artdeco modal defines its own width in the shadow tree.
    // Inline !important is deliberately scoped to this exact modal.
    setImportantStyle(dialog, 'width', 'min(1000px, calc(100vw - 48px))');
    setImportantStyle(dialog, 'max-width', 'calc(100vw - 48px)');
    setImportantStyle(dialog, 'box-sizing', 'border-box');

    for (const card of cards) {
      const attachment = card.querySelector('.jobs-resume-card__attachment');
      const filename = card.querySelector('.ui-attachment__filename');
      const menu = card.querySelector('.jobs-resume-card__options-button-container');
      if (!attachment || !filename || !menu ||
          !FILE_EXTENSION.test(filename.textContent.trim())) continue;

      card.setAttribute('data-li-settings-card', '');
      attachment.setAttribute('data-li-settings-main', '');
      filename.setAttribute('data-li-settings-name', '');
      menu.setAttribute('data-li-settings-menu', '');
      filename.title = filename.textContent.trim();

      setImportantStyle(card, 'width', '100%');
      setImportantStyle(card, 'max-width', '100%');
      setImportantStyle(card, 'box-sizing', 'border-box');
      setImportantStyle(attachment, 'flex', '1 1 auto');
      setImportantStyle(attachment, 'min-width', '0');
      setImportantStyle(filename, 'white-space', 'nowrap');
      setImportantStyle(filename, 'text-overflow', 'clip');
      setImportantStyle(filename, 'max-width', '100%');
      setImportantStyle(filename, 'overflow-x', 'auto');
      setImportantStyle(filename, 'overflow-y', 'hidden');
      setImportantStyle(menu, 'flex', '0 0 auto');

      // Stretch the old Ember list and its wrappers to fill the wider dialog.
      // Avoid touching the header, action bar, or anything outside this modal.
      for (let parent = card.parentElement;
           parent && parent !== dialog &&
           !parent.classList.contains('artdeco-modal__content');
           parent = parent.parentElement) {
        parent.setAttribute('data-li-settings-stretch', '');
        setImportantStyle(parent, 'width', '100%');
        setImportantStyle(parent, 'max-width', 'none');
        setImportantStyle(parent, 'min-width', '0');
      }
    }
  }

  // Observe the document and every reachable open Shadow DOM root. LinkedIn
  // has moved parts of Jobs between roots before; the scanner is not tied to
  // a single host element such as #interop-outlet.
  const rootObservers = new WeakMap();

  function observeRoot(root) {
    if (rootObservers.has(root)) return;
    const target = root.nodeType === Node.DOCUMENT_NODE
      ? root.documentElement : root;
    if (!target) return;

    const observer = new MutationObserver(scheduleScan);
    observer.observe(target, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "class", "style", "role", "aria-label",
        "aria-checked", "aria-selected", "aria-expanded",
        "aria-modal", "hidden", "open"
      ]
    });
    rootObservers.set(root, observer);
  }

  function collectOpenRoots(root, output = []) {
    output.push(root);
    for (const element of root.querySelectorAll("*")) {
      if (element.shadowRoot) collectOpenRoots(element.shadowRoot, output);
    }
    return output;
  }

  function scan() {
    const roots = collectOpenRoots(document);
    for (const root of roots) {
      observeRoot(root);
      scanEasyApply(root);
      fixLegacySavedResumeDialog(root);
    }
    fixSettingsDialog();

    // Expose a simple DOM marker so the installed version can be verified
    // from DevTools without relying on console messages.
    const enhancedCards = roots.reduce((total, root) =>
      total + root.querySelectorAll("[data-li-auto-card]").length, 0);
    document.documentElement.setAttribute(
      "data-li-resume-layout-fix-version", "1.1.0"
    );
    document.documentElement.setAttribute(
      "data-li-resume-layout-fix-cards", String(enhancedCards)
    );
    document.documentElement.setAttribute(
      "data-li-resume-layout-fix-roots", String(roots.length)
    );
  }

  let scanScheduled = false;
  function scheduleScan() {
    if (scanScheduled) return;
    scanScheduled = true;
    requestAnimationFrame(() => {
      scanScheduled = false;
      scan();
    });
  }

  scan();
  // Covers controls that reveal already-rendered resumes without inserting nodes.
  document.addEventListener("click", scheduleScan, true);
  window.addEventListener("resize", scheduleScan, { passive: true });
})();
