figma.showUI(__html__, { width: 420, height: 280 });

// ─── Design System (런타임에 JSON에서 주입됨) ─────────
var DS = null;

figma.ui.onmessage = async function (msg) {
  if (msg.type === "cancel") {
    figma.closePlugin();
    return;
  }
  if (msg.type === "import") {
    try {
      var data = JSON.parse(msg.json);
      await buildPage(data);
      figma.notify("✓ 레이아웃 생성 완료");
      figma.closePlugin();
    } catch (err) {
      figma.notify("오류: " + err.message, { error: true });
    }
  }
};

// ─── Page ─────────────────────────────────────────────
async function buildPage(data) {
  DS = data.designSystem || defaultDS();
  await preloadFonts();

  var page = figma.currentPage;
  var frames = data.type === "PAGE" ? data.frames : [data];
  var xOffset = 0;

  for (var i = 0; i < frames.length; i++) {
    var frame = await buildFrame(frames[i]);
    frame.x = xOffset;
    frame.y = 0;
    page.appendChild(frame);
    xOffset += frame.width + 120;
  }

  figma.viewport.scrollAndZoomIntoView(page.children);
}

// ─── Frame ────────────────────────────────────────────
async function buildFrame(frameData) {
  var frame = figma.createFrame();
  frame.name = frameData.name || "Frame";
  frame.resize(frameData.width || 1440, 100);
  frame.layoutMode = frameData.layoutMode || "VERTICAL";
  frame.primaryAxisSizingMode = frameData.primaryAxisSizingMode || "AUTO";
  frame.counterAxisSizingMode = frameData.counterAxisSizingMode || "FIXED";
  frame.paddingLeft = frameData.paddingLeft || 0;
  frame.paddingRight = frameData.paddingRight || 0;
  frame.paddingTop = frameData.paddingTop || 0;
  frame.paddingBottom = frameData.paddingBottom || 0;
  frame.itemSpacing = frameData.itemSpacing || 0;
  if (frameData.layoutWrap) frame.layoutWrap = frameData.layoutWrap;
  if (frameData.cornerRadius) frame.cornerRadius = frameData.cornerRadius;
  applyFills(frame, frameData.fills, hex(DS.colors.bg.muted));

  if (frameData.children) {
    for (var i = 0; i < frameData.children.length; i++) {
      var child = frameData.children[i];
      var node = await buildNode(child);
      frame.appendChild(node);
      if (child.layoutAlign) node.layoutAlign = child.layoutAlign;
    }
  }

  return frame;
}

// ─── Node 분기 ────────────────────────────────────────
async function buildNode(nodeData) {
  if (nodeData.type === "FRAME") return buildFrame(nodeData);
  if (nodeData.type === "INSTANCE") return buildComponent(nodeData);
  return renderGenericCard(nodeData);
}

// ─── Component 분기 ───────────────────────────────────
async function buildComponent(data) {
  var name = data.name || "";
  if (name === "header") return renderHeader(data);
  if (name === "navbar") return renderNavbar(data);
  if (name === "sidebar") return renderSidebar(data);
  if (name === "breadcrumb") return renderBreadcrumb(data);
  if (name === "tabs") return renderTabs(data);
  if (name === "button") return renderButton(data);
  if (name === "input") return renderInput(data);
  if (name === "select") return renderSelect(data);
  if (name === "textarea") return renderTextarea(data);
  if (name === "checkbox") return renderCheckbox(data);
  if (name === "toggle") return renderToggle(data);
  if (name === "badge") return renderBadge(data);
  if (name === "avatar") return renderAvatar(data);
  if (name === "alert") return renderAlert(data);
  if (name === "toast") return renderToast(data);
  if (name === "skeleton") return renderSkeleton(data);
  if (name === "card") return renderCard(data);
  if (name === "modal") return renderModal(data);
  if (name === "divider") return renderDivider(data);
  if (name === "statCard") return renderStatCard(data);
  if (name === "chartCard") return renderChartCard(data);
  if (name === "dataTable") return renderDataTable(data);
  if (name === "filterBar") return renderFilterBar(data);
  if (name === "detailCard") return renderDetailCard(data);
  if (name === "listItem") return renderListItem(data);
  if (name === "pagination") return renderPagination(data);
  return renderGenericCard(data);
}

// ─── navbar ───────────────────────────────────────────
async function renderNavbar(data) {
  var frame = figma.createFrame();
  frame.name = "navbar";
  frame.layoutMode = "HORIZONTAL";
  frame.primaryAxisSizingMode = "AUTO";
  frame.counterAxisSizingMode = "AUTO";
  frame.paddingLeft = DS.spacing[6];
  frame.paddingRight = DS.spacing[6];
  frame.paddingTop = DS.spacing[3];
  frame.paddingBottom = DS.spacing[3];
  frame.itemSpacing = DS.spacing[8];
  frame.fills = [{ type: "SOLID", color: hex(DS.colors.bg.surface) }];
  frame.layoutAlign = "STRETCH";
  frame.counterAxisAlignItems = "CENTER";
  frame.effects = [{ type: "DROP_SHADOW", color: { r: 0, g: 0, b: 0, a: 0.05 }, offset: { x: 0, y: 1 }, radius: 4, visible: true, blendMode: "NORMAL" }];

  var logo = await makeText((data.props && data.props.logo) || "Logo", DS.typography.heading.sm.fontSize, 700, DS.colors.brand.primary);
  frame.appendChild(logo);

  var items = (data.props && data.props.items) || ["Home", "About", "Contact"];
  var navItems = figma.createFrame();
  navItems.name = "nav-items";
  navItems.layoutMode = "HORIZONTAL";
  navItems.primaryAxisSizingMode = "AUTO";
  navItems.counterAxisSizingMode = "AUTO";
  navItems.itemSpacing = DS.spacing[6];
  navItems.fills = [];
  navItems.layoutGrow = 1;

  for (var i = 0; i < items.length; i++) {
    var isActive = items[i] === (data.props && data.props.activeItem);
    var itemText = await makeText(items[i], DS.typography.body.md.fontSize, isActive ? 600 : 400, isActive ? DS.colors.brand.primary : DS.colors.text.secondary);
    navItems.appendChild(itemText);
  }
  frame.appendChild(navItems);
  return frame;
}

// ─── sidebar ──────────────────────────────────────────
async function renderSidebar(data) {
  var frame = createCard(data.width || 240, { padding: DS.spacing[4], gap: DS.spacing[1], radius: 0, shadow: false });
  frame.name = "sidebar";
  frame.fills = [{ type: "SOLID", color: hex(DS.colors.bg.surface) }];

  var items = (data.props && data.props.items) || ["Dashboard", "Analytics", "Settings"];
  for (var i = 0; i < items.length; i++) {
    var isActive = items[i] === (data.props && data.props.activeItem);
    var item = figma.createFrame();
    item.name = "sidebar-item";
    item.layoutMode = "HORIZONTAL";
    item.primaryAxisSizingMode = "AUTO";
    item.counterAxisSizingMode = "AUTO";
    item.paddingLeft = DS.spacing[3];
    item.paddingRight = DS.spacing[3];
    item.paddingTop = DS.spacing[2];
    item.paddingBottom = DS.spacing[2];
    item.cornerRadius = DS.radius.md;
    item.fills = isActive ? [{ type: "SOLID", color: hex(DS.colors.bg.accent) }] : [];
    item.layoutAlign = "STRETCH";

    var itemText = await makeText(items[i], DS.typography.body.md.fontSize, isActive ? 600 : 400, isActive ? DS.colors.brand.primary : DS.colors.text.primary);
    item.appendChild(itemText);
    frame.appendChild(item);
  }
  return frame;
}

// ─── breadcrumb ───────────────────────────────────────
async function renderBreadcrumb(data) {
  var frame = figma.createFrame();
  frame.name = "breadcrumb";
  frame.layoutMode = "HORIZONTAL";
  frame.primaryAxisSizingMode = "AUTO";
  frame.counterAxisSizingMode = "AUTO";
  frame.itemSpacing = DS.spacing[2];
  frame.fills = [];
  frame.counterAxisAlignItems = "CENTER";

  var items = (data.props && data.props.items) || ["Home", "Page"];
  for (var i = 0; i < items.length; i++) {
    var isLast = i === items.length - 1;
    var crumb = await makeText(items[i], DS.typography.body.sm.fontSize, isLast ? 600 : 400, isLast ? DS.colors.text.primary : DS.colors.text.secondary);
    frame.appendChild(crumb);
    if (!isLast) {
      var sep = await makeText("/", DS.typography.body.sm.fontSize, 400, DS.colors.text.secondary);
      frame.appendChild(sep);
    }
  }
  return frame;
}

// ─── tabs ─────────────────────────────────────────────
async function renderTabs(data) {
  var frame = figma.createFrame();
  frame.name = "tabs";
  frame.layoutMode = "HORIZONTAL";
  frame.primaryAxisSizingMode = "AUTO";
  frame.counterAxisSizingMode = "AUTO";
  frame.itemSpacing = 0;
  frame.fills = [{ type: "SOLID", color: hex(DS.colors.bg.surface) }];
  frame.layoutAlign = "STRETCH";

  var items = (data.props && data.props.items) || ["Tab 1", "Tab 2", "Tab 3"];
  var isPill = data.variant === "pill";

  for (var i = 0; i < items.length; i++) {
    var isActive = i === 0 || items[i] === (data.props && data.props.activeItem);
    var tab = figma.createFrame();
    tab.name = "tab";
    tab.layoutMode = "HORIZONTAL";
    tab.primaryAxisSizingMode = "AUTO";
    tab.counterAxisSizingMode = "AUTO";
    tab.paddingLeft = DS.spacing[4];
    tab.paddingRight = DS.spacing[4];
    tab.paddingTop = DS.spacing[2];
    tab.paddingBottom = DS.spacing[2];

    if (isPill) {
      tab.cornerRadius = DS.radius.xl;
      tab.fills = isActive ? [{ type: "SOLID", color: hex(DS.colors.brand.primary) }] : [];
    } else {
      tab.fills = [];
      if (isActive) {
        tab.strokes = [{ type: "SOLID", color: hex(DS.colors.brand.primary) }];
        tab.strokeWeight = 2;
        tab.strokeAlign = "OUTSIDE";
      }
    }

    var tabColor = isPill && isActive ? DS.colors.text.inverse : isActive ? DS.colors.brand.primary : DS.colors.text.secondary;
    var tabText = await makeText(items[i], DS.typography.body.md.fontSize, isActive ? 600 : 400, tabColor);
    tab.appendChild(tabText);
    frame.appendChild(tab);
  }
  return frame;
}

// ─── button ───────────────────────────────────────────
async function renderButton(data) {
  var variant = data.variant || "primary";
  var label = (data.props && data.props.label) || "Button";

  var bgColor = DS.colors.bg.surface;
  var textColor = DS.colors.text.primary;
  var borderColor = null;

  if (variant === "primary") { bgColor = DS.colors.brand.primary; textColor = DS.colors.text.inverse; }
  else if (variant === "secondary") { bgColor = DS.colors.bg.surface; textColor = DS.colors.brand.primary; borderColor = DS.colors.brand.primary; }
  else if (variant === "ghost") { bgColor = DS.colors.bg.muted; textColor = DS.colors.text.primary; }
  else if (variant === "danger") { bgColor = DS.colors.status.negative; textColor = DS.colors.text.inverse; }

  var frame = figma.createFrame();
  frame.name = "button-" + variant;
  frame.layoutMode = "HORIZONTAL";
  frame.primaryAxisSizingMode = "AUTO";
  frame.counterAxisSizingMode = "AUTO";
  frame.paddingLeft = DS.spacing[4];
  frame.paddingRight = DS.spacing[4];
  frame.paddingTop = DS.spacing[2];
  frame.paddingBottom = DS.spacing[2];
  frame.cornerRadius = DS.radius.md;
  frame.fills = [{ type: "SOLID", color: hex(bgColor) }];
  frame.primaryAxisAlignItems = "CENTER";
  frame.counterAxisAlignItems = "CENTER";

  if (borderColor) {
    frame.strokes = [{ type: "SOLID", color: hex(borderColor) }];
    frame.strokeWeight = 1;
  }

  var text = await makeText(label, DS.typography.body.md.fontSize, 600, textColor);
  frame.appendChild(text);
  return frame;
}

// ─── input ────────────────────────────────────────────
async function renderInput(data) {
  var variant = data.variant || "default";
  var frame = figma.createFrame();
  frame.name = "input";
  frame.layoutMode = "VERTICAL";
  frame.primaryAxisSizingMode = "AUTO";
  frame.counterAxisSizingMode = "FIXED";
  frame.resize(data.width || 280, 100);
  frame.itemSpacing = DS.spacing[1];
  frame.fills = [];

  if (data.props && data.props.label) {
    var label = await makeText(data.props.label, DS.typography.body.sm.fontSize, 600, DS.colors.text.primary);
    label.layoutAlign = "STRETCH";
    frame.appendChild(label);
  }

  var field = figma.createFrame();
  field.name = "input-field";
  field.layoutMode = "HORIZONTAL";
  field.primaryAxisSizingMode = "AUTO";
  field.counterAxisSizingMode = "FIXED";
  field.resize(data.width || 280, 40);
  field.paddingLeft = DS.spacing[3];
  field.paddingRight = DS.spacing[3];
  field.paddingTop = DS.spacing[2];
  field.paddingBottom = DS.spacing[2];
  field.cornerRadius = DS.radius.md;
  field.fills = [{ type: "SOLID", color: hex(DS.colors.bg.surface) }];
  field.strokes = [{ type: "SOLID", color: hex(variant === "error" ? DS.colors.status.negative : DS.colors.border.default) }];
  field.strokeWeight = 1;
  field.layoutAlign = "STRETCH";

  var placeholder = await makeText((data.props && data.props.placeholder) || "입력하세요", DS.typography.body.md.fontSize, 400, DS.colors.text.secondary);
  field.appendChild(placeholder);
  frame.appendChild(field);

  if (variant === "error" && data.props && data.props.errorMessage) {
    var errText = await makeText(data.props.errorMessage, DS.typography.body.sm.fontSize, 400, DS.colors.status.negative);
    errText.layoutAlign = "STRETCH";
    frame.appendChild(errText);
  }

  return frame;
}

// ─── select ───────────────────────────────────────────
async function renderSelect(data) {
  var frame = figma.createFrame();
  frame.name = "select";
  frame.layoutMode = "VERTICAL";
  frame.primaryAxisSizingMode = "AUTO";
  frame.counterAxisSizingMode = "FIXED";
  frame.resize(data.width || 280, 100);
  frame.itemSpacing = DS.spacing[1];
  frame.fills = [];

  if (data.props && data.props.label) {
    var label = await makeText(data.props.label, DS.typography.body.sm.fontSize, 600, DS.colors.text.primary);
    label.layoutAlign = "STRETCH";
    frame.appendChild(label);
  }

  var field = figma.createFrame();
  field.name = "select-field";
  field.layoutMode = "HORIZONTAL";
  field.primaryAxisSizingMode = "FIXED";
  field.counterAxisSizingMode = "AUTO";
  field.resize(data.width || 280, 40);
  field.paddingLeft = DS.spacing[3];
  field.paddingRight = DS.spacing[3];
  field.paddingTop = DS.spacing[2];
  field.paddingBottom = DS.spacing[2];
  field.cornerRadius = DS.radius.md;
  field.fills = [{ type: "SOLID", color: hex(DS.colors.bg.surface) }];
  field.strokes = [{ type: "SOLID", color: hex(DS.colors.border.default) }];
  field.strokeWeight = 1;
  field.layoutAlign = "STRETCH";
  field.counterAxisAlignItems = "CENTER";

  var placeholder = await makeText((data.props && data.props.placeholder) || "선택하세요", DS.typography.body.md.fontSize, 400, DS.colors.text.secondary);
  placeholder.layoutGrow = 1;
  field.appendChild(placeholder);

  var arrow = await makeText("▾", DS.typography.body.md.fontSize, 400, DS.colors.text.secondary);
  field.appendChild(arrow);
  frame.appendChild(field);
  return frame;
}

// ─── textarea ─────────────────────────────────────────
async function renderTextarea(data) {
  var frame = figma.createFrame();
  frame.name = "textarea";
  frame.layoutMode = "VERTICAL";
  frame.primaryAxisSizingMode = "AUTO";
  frame.counterAxisSizingMode = "FIXED";
  frame.resize(data.width || 280, 100);
  frame.itemSpacing = DS.spacing[1];
  frame.fills = [];

  if (data.props && data.props.label) {
    var label = await makeText(data.props.label, DS.typography.body.sm.fontSize, 600, DS.colors.text.primary);
    label.layoutAlign = "STRETCH";
    frame.appendChild(label);
  }

  var rows = (data.props && data.props.rows) || 4;
  var field = figma.createFrame();
  field.name = "textarea-field";
  field.layoutMode = "VERTICAL";
  field.primaryAxisSizingMode = "FIXED";
  field.counterAxisSizingMode = "FIXED";
  field.resize(data.width || 280, rows * 24);
  field.paddingLeft = DS.spacing[3];
  field.paddingRight = DS.spacing[3];
  field.paddingTop = DS.spacing[2];
  field.paddingBottom = DS.spacing[2];
  field.cornerRadius = DS.radius.md;
  field.fills = [{ type: "SOLID", color: hex(DS.colors.bg.surface) }];
  field.strokes = [{ type: "SOLID", color: hex(DS.colors.border.default) }];
  field.strokeWeight = 1;
  field.layoutAlign = "STRETCH";

  var placeholder = await makeText((data.props && data.props.placeholder) || "내용을 입력하세요", DS.typography.body.md.fontSize, 400, DS.colors.text.secondary);
  field.appendChild(placeholder);
  frame.appendChild(field);
  return frame;
}

// ─── checkbox ─────────────────────────────────────────
async function renderCheckbox(data) {
  var variant = data.variant || "default";
  var isChecked = variant === "checked" || (data.props && data.props.checked);

  var frame = figma.createFrame();
  frame.name = "checkbox";
  frame.layoutMode = "HORIZONTAL";
  frame.primaryAxisSizingMode = "AUTO";
  frame.counterAxisSizingMode = "AUTO";
  frame.itemSpacing = DS.spacing[2];
  frame.fills = [];
  frame.counterAxisAlignItems = "CENTER";

  var box = figma.createFrame();
  box.name = "checkbox-box";
  box.resize(16, 16);
  box.cornerRadius = DS.radius.sm;
  box.fills = isChecked ? [{ type: "SOLID", color: hex(DS.colors.brand.primary) }] : [{ type: "SOLID", color: hex(DS.colors.bg.surface) }];
  box.strokes = [{ type: "SOLID", color: hex(isChecked ? DS.colors.brand.primary : DS.colors.border.default) }];
  box.strokeWeight = 1.5;

  if (isChecked) {
    box.layoutMode = "HORIZONTAL";
    box.primaryAxisAlignItems = "CENTER";
    box.counterAxisAlignItems = "CENTER";
    var check = await makeText("✓", 10, 700, DS.colors.text.inverse);
    box.appendChild(check);
  }
  frame.appendChild(box);

  if (data.props && data.props.label) {
    var label = await makeText(data.props.label, DS.typography.body.md.fontSize, 400, DS.colors.text.primary);
    frame.appendChild(label);
  }
  return frame;
}

// ─── toggle ───────────────────────────────────────────
async function renderToggle(data) {
  var isOn = data.variant === "on" || (data.props && data.props.enabled);

  var frame = figma.createFrame();
  frame.name = "toggle";
  frame.layoutMode = "HORIZONTAL";
  frame.primaryAxisSizingMode = "AUTO";
  frame.counterAxisSizingMode = "AUTO";
  frame.itemSpacing = DS.spacing[2];
  frame.fills = [];
  frame.counterAxisAlignItems = "CENTER";

  var track = figma.createFrame();
  track.name = "toggle-track";
  track.resize(40, 24);
  track.cornerRadius = 12;
  track.fills = [{ type: "SOLID", color: hex(isOn ? DS.colors.brand.primary : DS.colors.border.default) }];

  var thumb = figma.createFrame();
  thumb.name = "toggle-thumb";
  thumb.resize(18, 18);
  thumb.cornerRadius = 9;
  thumb.fills = [{ type: "SOLID", color: hex(DS.colors.text.inverse) }];
  thumb.x = isOn ? 19 : 3;
  thumb.y = 3;
  track.appendChild(thumb);
  frame.appendChild(track);

  if (data.props && data.props.label) {
    var label = await makeText(data.props.label, DS.typography.body.md.fontSize, 400, DS.colors.text.primary);
    frame.appendChild(label);
  }
  return frame;
}

// ─── badge ────────────────────────────────────────────
async function renderBadge(data) {
  var variant = data.variant || "default";
  var colors = {
    default: { bg: DS.colors.bg.muted, text: DS.colors.text.secondary },
    success: { bg: "#D1FAE5", text: DS.colors.status.positive },
    warning: { bg: "#FEF3C7", text: DS.colors.status.warning },
    error: { bg: "#FEE2E2", text: DS.colors.status.negative },
    info: { bg: DS.colors.bg.accent, text: DS.colors.brand.primary },
  };
  var c = colors[variant] || colors.default;

  var frame = figma.createFrame();
  frame.name = "badge-" + variant;
  frame.layoutMode = "HORIZONTAL";
  frame.primaryAxisSizingMode = "AUTO";
  frame.counterAxisSizingMode = "AUTO";
  frame.paddingLeft = DS.spacing[2];
  frame.paddingRight = DS.spacing[2];
  frame.paddingTop = 2;
  frame.paddingBottom = 2;
  frame.cornerRadius = DS.radius.xl;
  frame.fills = [{ type: "SOLID", color: hex(c.bg) }];

  var text = await makeText((data.props && data.props.label) || variant, DS.typography.body.sm.fontSize, 600, c.text);
  frame.appendChild(text);
  return frame;
}

// ─── avatar ───────────────────────────────────────────
async function renderAvatar(data) {
  var sizeMap = { sm: 32, md: 40, lg: 56 };
  var sz = sizeMap[data.variant] || 40;
  var name = (data.props && data.props.name) || "U";
  var initials = name.split(" ").map(function (n) { return n[0]; }).slice(0, 2).join("").toUpperCase();

  var frame = figma.createFrame();
  frame.name = "avatar";
  frame.resize(sz, sz);
  frame.cornerRadius = sz / 2;
  frame.fills = [{ type: "SOLID", color: hex(DS.colors.bg.accent) }];
  frame.layoutMode = "HORIZONTAL";
  frame.primaryAxisAlignItems = "CENTER";
  frame.counterAxisAlignItems = "CENTER";

  var text = await makeText(initials, sz * 0.35, 600, DS.colors.brand.primary);
  frame.appendChild(text);
  return frame;
}

// ─── alert ────────────────────────────────────────────
async function renderAlert(data) {
  var variant = data.variant || "info";
  var colors = {
    info: { bg: DS.colors.bg.accent, border: DS.colors.brand.primary, text: DS.colors.brand.primary },
    success: { bg: "#D1FAE5", border: DS.colors.status.positive, text: DS.colors.status.positive },
    warning: { bg: "#FEF3C7", border: DS.colors.status.warning, text: DS.colors.status.warning },
    error: { bg: "#FEE2E2", border: DS.colors.status.negative, text: DS.colors.status.negative },
  };
  var c = colors[variant] || colors.info;

  var frame = createCard(data.width, { padding: DS.spacing[4], gap: DS.spacing[1], shadow: false });
  frame.name = "alert-" + variant;
  frame.fills = [{ type: "SOLID", color: hex(c.bg) }];
  frame.strokes = [{ type: "SOLID", color: hex(c.border) }];
  frame.strokeWeight = 1;

  var title = await makeText((data.props && data.props.title) || variant, DS.typography.body.md.fontSize, 600, c.text);
  title.layoutAlign = "STRETCH";
  frame.appendChild(title);

  if (data.props && data.props.message) {
    var msg = await makeText(data.props.message, DS.typography.body.sm.fontSize, 400, DS.colors.text.primary);
    msg.layoutAlign = "STRETCH";
    frame.appendChild(msg);
  }
  return frame;
}

// ─── toast ────────────────────────────────────────────
async function renderToast(data) {
  var variant = data.variant || "info";
  var iconMap = { info: "ℹ", success: "✓", warning: "⚠", error: "✕" };
  var colorMap = {
    info: DS.colors.brand.primary,
    success: DS.colors.status.positive,
    warning: DS.colors.status.warning,
    error: DS.colors.status.negative,
  };

  var frame = figma.createFrame();
  frame.name = "toast-" + variant;
  frame.layoutMode = "HORIZONTAL";
  frame.primaryAxisSizingMode = "AUTO";
  frame.counterAxisSizingMode = "AUTO";
  frame.paddingLeft = DS.spacing[4];
  frame.paddingRight = DS.spacing[4];
  frame.paddingTop = DS.spacing[3];
  frame.paddingBottom = DS.spacing[3];
  frame.itemSpacing = DS.spacing[3];
  frame.cornerRadius = DS.radius.md;
  frame.fills = [{ type: "SOLID", color: hex(DS.colors.bg.surface) }];
  frame.effects = [{ type: "DROP_SHADOW", color: { r: 0, g: 0, b: 0, a: 0.12 }, offset: { x: 0, y: 4 }, radius: 12, visible: true, blendMode: "NORMAL" }];
  frame.counterAxisAlignItems = "CENTER";

  var icon = await makeText(iconMap[variant] || "ℹ", DS.typography.body.md.fontSize, 700, colorMap[variant]);
  frame.appendChild(icon);

  var msg = await makeText((data.props && data.props.message) || "알림 메시지", DS.typography.body.md.fontSize, 400, DS.colors.text.primary);
  frame.appendChild(msg);
  return frame;
}

// ─── skeleton ─────────────────────────────────────────
async function renderSkeleton(data) {
  var variant = data.variant || "text";
  var frame = createCard(data.width, { padding: DS.spacing[4], gap: DS.spacing[2], shadow: false });
  frame.name = "skeleton-" + variant;
  frame.fills = [{ type: "SOLID", color: hex(DS.colors.bg.surface) }];

  if (variant === "avatar") {
    var circle = figma.createFrame();
    circle.resize(40, 40);
    circle.cornerRadius = 20;
    circle.fills = [{ type: "SOLID", color: hex(DS.colors.bg.muted) }];
    frame.appendChild(circle);
  }

  var lines = (data.props && data.props.lines) || (variant === "card" ? 4 : 3);
  for (var i = 0; i < lines; i++) {
    var line = figma.createFrame();
    line.name = "skeleton-line";
    line.resize(i === lines - 1 ? Math.floor((data.width || 300) * 0.6) : (data.width || 300) - DS.spacing[4] * 2, 12);
    line.cornerRadius = DS.radius.sm;
    line.fills = [{ type: "SOLID", color: hex(DS.colors.bg.muted) }];
    line.layoutAlign = i < lines - 1 ? "STRETCH" : "INHERIT";
    frame.appendChild(line);
  }
  return frame;
}

// ─── card ─────────────────────────────────────────────
async function renderCard(data) {
  var isBordered = data.variant === "bordered";
  var frame = createCard(data.width, { padding: DS.spacing[4], gap: DS.spacing[2], shadow: !isBordered });
  frame.name = "card";

  if (isBordered) {
    frame.strokes = [{ type: "SOLID", color: hex(DS.colors.border.default) }];
    frame.strokeWeight = 1;
  }

  if (data.props && data.props.title) {
    var title = await makeText(data.props.title, DS.typography.heading.sm.fontSize, DS.typography.heading.sm.fontWeight, DS.colors.text.primary);
    title.layoutAlign = "STRETCH";
    frame.appendChild(title);
  }

  if (data.props && data.props.description) {
    var desc = await makeText(data.props.description, DS.typography.body.md.fontSize, 400, DS.colors.text.secondary);
    desc.layoutAlign = "STRETCH";
    frame.appendChild(desc);
  }
  return frame;
}

// ─── modal ────────────────────────────────────────────
async function renderModal(data) {
  var frame = createCard(data.width || 480, { padding: DS.spacing[6], gap: DS.spacing[4] });
  frame.name = "modal";

  var title = await makeText((data.props && data.props.title) || "모달 제목", DS.typography.heading.md.fontSize, DS.typography.heading.md.fontWeight, DS.colors.text.primary);
  title.layoutAlign = "STRETCH";
  frame.appendChild(title);

  if (data.props && data.props.description) {
    var desc = await makeText(data.props.description, DS.typography.body.md.fontSize, 400, DS.colors.text.secondary);
    desc.layoutAlign = "STRETCH";
    frame.appendChild(desc);
  }

  var actions = figma.createFrame();
  actions.name = "modal-actions";
  actions.layoutMode = "HORIZONTAL";
  actions.primaryAxisSizingMode = "AUTO";
  actions.counterAxisSizingMode = "AUTO";
  actions.itemSpacing = DS.spacing[2];
  actions.fills = [];
  actions.primaryAxisAlignItems = "MAX";
  actions.layoutAlign = "STRETCH";

  var cancelBtn = await renderButton({ variant: "secondary", props: { label: (data.props && data.props.cancelLabel) || "취소" } });
  var confirmBtn = await renderButton({ variant: "primary", props: { label: (data.props && data.props.confirmLabel) || "확인" } });
  actions.appendChild(cancelBtn);
  actions.appendChild(confirmBtn);
  frame.appendChild(actions);
  return frame;
}

// ─── divider ──────────────────────────────────────────
async function renderDivider(data) {
  var isVertical = data.variant === "vertical";
  var frame = figma.createFrame();
  frame.name = "divider";
  frame.fills = [];

  if (isVertical) {
    frame.resize(1, data.height || 40);
    frame.fills = [{ type: "SOLID", color: hex(DS.colors.border.default) }];
  } else {
    frame.layoutMode = "HORIZONTAL";
    frame.primaryAxisSizingMode = "AUTO";
    frame.counterAxisSizingMode = "AUTO";
    frame.itemSpacing = DS.spacing[3];
    frame.counterAxisAlignItems = "CENTER";
    frame.layoutAlign = "STRETCH";

    var line1 = figma.createFrame();
    line1.name = "line";
    line1.resize(60, 1);
    line1.fills = [{ type: "SOLID", color: hex(DS.colors.border.default) }];
    line1.layoutGrow = 1;
    frame.appendChild(line1);

    if (data.props && data.props.label) {
      var label = await makeText(data.props.label, DS.typography.body.sm.fontSize, 400, DS.colors.text.secondary);
      frame.appendChild(label);
    }

    var line2 = figma.createFrame();
    line2.name = "line";
    line2.resize(60, 1);
    line2.fills = [{ type: "SOLID", color: hex(DS.colors.border.default) }];
    line2.layoutGrow = 1;
    frame.appendChild(line2);
  }
  return frame;
}

// ─── header ───────────────────────────────────────────
async function renderHeader(data) {
  var frame = createCard(data.width, { padding: DS.spacing[6], gap: DS.spacing[1], radius: 0, shadow: false });
  frame.name = "header";
  frame.fills = [{ type: "SOLID", color: hex(DS.colors.bg.surface) }];

  var title = await makeText(
    (data.props && data.props.title) || "Page Title",
    DS.typography.heading.lg.fontSize,
    DS.typography.heading.lg.fontWeight,
    DS.colors.text.primary
  );
  title.layoutAlign = "STRETCH";
  frame.appendChild(title);

  if (data.props && data.props.subtitle) {
    var subtitle = await makeText(
      data.props.subtitle,
      DS.typography.body.md.fontSize,
      DS.typography.body.md.fontWeight,
      DS.colors.text.secondary
    );
    subtitle.layoutAlign = "STRETCH";
    frame.appendChild(subtitle);
  }

  return frame;
}

// ─── statCard ─────────────────────────────────────────
async function renderStatCard(data) {
  var frame = createCard(data.width, { padding: DS.spacing[4], gap: DS.spacing[1] });
  frame.name = "statCard";

  var label = await makeText(
    (data.props && data.props.label) || "Label",
    DS.typography.body.sm.fontSize,
    DS.typography.body.sm.fontWeight,
    DS.colors.text.secondary
  );
  label.layoutAlign = "STRETCH";
  frame.appendChild(label);

  var value = await makeText(
    (data.props && data.props.value) || "-",
    DS.typography.heading.lg.fontSize,
    DS.typography.heading.lg.fontWeight,
    DS.colors.text.primary
  );
  value.layoutAlign = "STRETCH";
  frame.appendChild(value);

  if (data.props && data.props.change) {
    var isPos = data.variant === "positive" || data.props.change.charAt(0) === "+";
    var changeColor = isPos ? DS.colors.status.positive : DS.colors.status.negative;
    var change = await makeText(
      data.props.change,
      DS.typography.body.sm.fontSize,
      DS.typography.body.sm.fontWeight,
      changeColor
    );
    change.layoutAlign = "STRETCH";
    frame.appendChild(change);
  }

  return frame;
}

// ─── chartCard ────────────────────────────────────────
async function renderChartCard(data) {
  var frame = createCard(data.width, { padding: DS.spacing[4], gap: DS.spacing[3], radius: DS.radius.lg });
  frame.name = "chartCard";

  var title = await makeText(
    (data.props && data.props.title) || "Chart",
    DS.typography.heading.sm.fontSize,
    DS.typography.heading.sm.fontWeight,
    DS.colors.text.primary
  );
  title.layoutAlign = "STRETCH";
  frame.appendChild(title);

  var chartArea = figma.createFrame();
  chartArea.name = "chart-area";
  chartArea.layoutMode = "VERTICAL";
  chartArea.primaryAxisSizingMode = "FIXED";
  chartArea.counterAxisSizingMode = "FIXED";
  chartArea.resize((data.width || 300) - DS.spacing[4] * 2, 160);
  chartArea.cornerRadius = DS.radius.sm;
  chartArea.fills = [{ type: "SOLID", color: hex(DS.colors.bg.accent) }];
  chartArea.layoutAlign = "STRETCH";
  chartArea.paddingLeft = DS.spacing[3];
  chartArea.paddingTop = DS.spacing[3];

  var chartLabel = await makeText(
    (data.props && data.props.chartType) || "chart",
    DS.typography.body.sm.fontSize,
    DS.typography.body.sm.fontWeight,
    DS.colors.brand.primary
  );
  chartArea.appendChild(chartLabel);
  frame.appendChild(chartArea);

  return frame;
}

// ─── dataTable ────────────────────────────────────────
async function renderDataTable(data) {
  var frame = createCard(data.width, { padding: DS.spacing[4], gap: DS.spacing[3], radius: DS.radius.lg });
  frame.name = "dataTable";

  var title = await makeText(
    (data.props && data.props.title) || "Table",
    DS.typography.heading.sm.fontSize,
    DS.typography.heading.sm.fontWeight,
    DS.colors.text.primary
  );
  title.layoutAlign = "STRETCH";
  frame.appendChild(title);

  var columns = (data.props && data.props.columns) || ["Column 1", "Column 2", "Column 3"];
  var rowCount = (data.props && data.props.rowCount) || 4;
  var tableWidth = (data.width || 300) - DS.spacing[4] * 2;
  var colWidth = Math.floor(tableWidth / columns.length);

  var headerRow = figma.createFrame();
  headerRow.name = "table-header";
  headerRow.layoutMode = "HORIZONTAL";
  headerRow.primaryAxisSizingMode = "FIXED";
  headerRow.counterAxisSizingMode = "AUTO";
  headerRow.resize(tableWidth, 32);
  headerRow.paddingLeft = DS.spacing[2];
  headerRow.paddingRight = DS.spacing[2];
  headerRow.paddingTop = DS.spacing[2];
  headerRow.paddingBottom = DS.spacing[2];
  headerRow.itemSpacing = 0;
  headerRow.fills = [{ type: "SOLID", color: hex(DS.colors.bg.muted) }];
  headerRow.cornerRadius = DS.radius.sm;
  headerRow.layoutAlign = "STRETCH";

  for (var c = 0; c < columns.length; c++) {
    var colText = await makeText(columns[c], DS.typography.body.sm.fontSize, 600, DS.colors.text.secondary);
    colText.resize(colWidth, colText.height);
    headerRow.appendChild(colText);
  }
  frame.appendChild(headerRow);

  for (var r = 0; r < rowCount; r++) {
    var row = figma.createFrame();
    row.name = "row-" + (r + 1);
    row.layoutMode = "HORIZONTAL";
    row.primaryAxisSizingMode = "FIXED";
    row.counterAxisSizingMode = "AUTO";
    row.resize(tableWidth, 32);
    row.paddingLeft = DS.spacing[2];
    row.paddingRight = DS.spacing[2];
    row.paddingTop = DS.spacing[2];
    row.paddingBottom = DS.spacing[2];
    row.itemSpacing = 0;
    row.fills = [];
    row.layoutAlign = "STRETCH";

    for (var cc = 0; cc < columns.length; cc++) {
      var cell = figma.createFrame();
      cell.name = "cell";
      cell.resize(colWidth, 20);
      cell.cornerRadius = 2;
      cell.fills = [{ type: "SOLID", color: hex(DS.colors.border.default) }];
      row.appendChild(cell);
    }
    frame.appendChild(row);
  }

  return frame;
}

// ─── filterBar ────────────────────────────────────────
async function renderFilterBar(data) {
  var frame = figma.createFrame();
  frame.name = "filterBar";
  frame.layoutMode = "HORIZONTAL";
  frame.primaryAxisSizingMode = "AUTO";
  frame.counterAxisSizingMode = "AUTO";
  frame.paddingLeft = DS.spacing[4];
  frame.paddingRight = DS.spacing[4];
  frame.paddingTop = DS.spacing[3];
  frame.paddingBottom = DS.spacing[3];
  frame.itemSpacing = DS.spacing[2];
  frame.cornerRadius = DS.radius.md;
  frame.fills = [{ type: "SOLID", color: hex(DS.colors.bg.surface) }];
  frame.layoutAlign = "STRETCH";

  var filters = (data.props && data.props.filters) || ["Filter"];
  for (var i = 0; i < filters.length; i++) {
    var chip = figma.createFrame();
    chip.name = "chip";
    chip.layoutMode = "HORIZONTAL";
    chip.primaryAxisSizingMode = "AUTO";
    chip.counterAxisSizingMode = "AUTO";
    chip.paddingLeft = DS.spacing[3];
    chip.paddingRight = DS.spacing[3];
    chip.paddingTop = DS.spacing[1];
    chip.paddingBottom = DS.spacing[1];
    chip.cornerRadius = DS.radius.xl;
    chip.fills = [{ type: "SOLID", color: hex(DS.colors.bg.muted) }];
    chip.strokes = [{ type: "SOLID", color: hex(DS.colors.border.default) }];
    chip.strokeWeight = 1;

    var chipText = await makeText(filters[i], DS.typography.body.sm.fontSize, DS.typography.body.sm.fontWeight, DS.colors.text.primary);
    chip.appendChild(chipText);
    frame.appendChild(chip);
  }

  return frame;
}

// ─── detailCard ───────────────────────────────────────
async function renderDetailCard(data) {
  var frame = createCard(data.width, { padding: DS.spacing[4], gap: DS.spacing[3] });
  frame.name = "detailCard";

  var title = await makeText(
    (data.props && data.props.title) || "Detail",
    DS.typography.heading.sm.fontSize,
    DS.typography.heading.sm.fontWeight,
    DS.colors.text.primary
  );
  title.layoutAlign = "STRETCH";
  frame.appendChild(title);

  var fields = (data.props && data.props.fields) || ["Field 1", "Field 2"];
  for (var i = 0; i < fields.length; i++) {
    var row = figma.createFrame();
    row.name = "field-row";
    row.layoutMode = "HORIZONTAL";
    row.primaryAxisSizingMode = "AUTO";
    row.counterAxisSizingMode = "AUTO";
    row.itemSpacing = DS.spacing[4];
    row.fills = [];
    row.layoutAlign = "STRETCH";

    var fieldLabel = await makeText(fields[i], DS.typography.body.sm.fontSize, DS.typography.body.sm.fontWeight, DS.colors.text.secondary);
    fieldLabel.resize(100, fieldLabel.height);
    row.appendChild(fieldLabel);

    var fieldValue = figma.createFrame();
    fieldValue.name = "value-placeholder";
    fieldValue.resize(140, 16);
    fieldValue.cornerRadius = 2;
    fieldValue.fills = [{ type: "SOLID", color: hex(DS.colors.border.default) }];
    row.appendChild(fieldValue);

    frame.appendChild(row);
  }

  return frame;
}

// ─── listItem ─────────────────────────────────────────
async function renderListItem(data) {
  var frame = figma.createFrame();
  frame.name = "listItem";
  frame.layoutMode = "HORIZONTAL";
  frame.primaryAxisSizingMode = "AUTO";
  frame.counterAxisSizingMode = "AUTO";
  frame.paddingLeft = DS.spacing[4];
  frame.paddingRight = DS.spacing[4];
  frame.paddingTop = DS.spacing[3];
  frame.paddingBottom = DS.spacing[3];
  frame.itemSpacing = DS.spacing[4];
  frame.fills = [{ type: "SOLID", color: hex(DS.colors.bg.surface) }];
  frame.layoutAlign = "STRETCH";

  var content = figma.createFrame();
  content.name = "content";
  content.layoutMode = "VERTICAL";
  content.primaryAxisSizingMode = "AUTO";
  content.counterAxisSizingMode = "AUTO";
  content.itemSpacing = DS.spacing[1];
  content.fills = [];
  content.layoutGrow = 1;

  var itemTitle = await makeText(
    (data.props && data.props.title) || "Item Title",
    DS.typography.body.md.fontSize,
    600,
    DS.colors.text.primary
  );
  content.appendChild(itemTitle);

  if (data.props && data.props.description) {
    var desc = await makeText(data.props.description, DS.typography.body.sm.fontSize, DS.typography.body.sm.fontWeight, DS.colors.text.secondary);
    content.appendChild(desc);
  }
  frame.appendChild(content);

  if (data.props && data.props.meta) {
    var meta = await makeText(data.props.meta, DS.typography.body.sm.fontSize, DS.typography.body.sm.fontWeight, DS.colors.text.secondary);
    frame.appendChild(meta);
  }

  return frame;
}

// ─── pagination ───────────────────────────────────────
async function renderPagination(data) {
  var frame = figma.createFrame();
  frame.name = "pagination";
  frame.layoutMode = "HORIZONTAL";
  frame.primaryAxisSizingMode = "AUTO";
  frame.counterAxisSizingMode = "AUTO";
  frame.paddingLeft = DS.spacing[4];
  frame.paddingRight = DS.spacing[4];
  frame.paddingTop = DS.spacing[3];
  frame.paddingBottom = DS.spacing[3];
  frame.itemSpacing = DS.spacing[1];
  frame.cornerRadius = DS.radius.md;
  frame.fills = [{ type: "SOLID", color: hex(DS.colors.bg.surface) }];
  frame.layoutAlign = "STRETCH";
  frame.primaryAxisAlignItems = "CENTER";
  frame.counterAxisAlignItems = "CENTER";

  var totalPages = (data.props && data.props.totalPages) || 5;
  var pageLabels = ["<"];
  for (var i = 1; i <= Math.min(totalPages, 5); i++) pageLabels.push(String(i));
  if (totalPages > 5) pageLabels.push("...");
  pageLabels.push(">");

  for (var p = 0; p < pageLabels.length; p++) {
    var isActive = pageLabels[p] === "1";
    var btn = figma.createFrame();
    btn.name = "page-btn";
    btn.layoutMode = "HORIZONTAL";
    btn.primaryAxisSizingMode = "AUTO";
    btn.counterAxisSizingMode = "AUTO";
    btn.paddingLeft = DS.spacing[2];
    btn.paddingRight = DS.spacing[2];
    btn.paddingTop = DS.spacing[1];
    btn.paddingBottom = DS.spacing[1];
    btn.cornerRadius = DS.radius.sm;
    btn.fills = isActive ? [{ type: "SOLID", color: hex(DS.colors.brand.primary) }] : [];

    var btnColor = isActive ? DS.colors.text.inverse : DS.colors.text.secondary;
    var btnText = await makeText(pageLabels[p], DS.typography.body.sm.fontSize, DS.typography.body.sm.fontWeight, btnColor);
    btn.appendChild(btnText);
    frame.appendChild(btn);
  }

  return frame;
}

// ─── Generic fallback ─────────────────────────────────
async function renderGenericCard(data) {
  var frame = createCard(data.width, { padding: DS.spacing[4], gap: DS.spacing[2] });
  frame.name = data.name || data.component || "Component";

  var label = await makeText(
    data.name || data.component || "Component",
    DS.typography.body.md.fontSize,
    600,
    DS.colors.text.primary
  );
  label.layoutAlign = "STRETCH";
  frame.appendChild(label);

  return frame;
}

// ─── 공통 카드 프레임 생성 ────────────────────────────
function createCard(width, opts) {
  var frame = figma.createFrame();
  frame.layoutMode = "VERTICAL";
  frame.primaryAxisSizingMode = "AUTO";
  frame.counterAxisSizingMode = "FIXED";
  frame.resize(width || 300, 100);
  frame.paddingLeft = opts.padding || DS.spacing[4];
  frame.paddingRight = opts.padding || DS.spacing[4];
  frame.paddingTop = opts.padding || DS.spacing[4];
  frame.paddingBottom = opts.padding || DS.spacing[4];
  frame.itemSpacing = opts.gap || DS.spacing[2];
  frame.cornerRadius = opts.radius !== undefined ? opts.radius : DS.radius.md;
  frame.fills = [{ type: "SOLID", color: hex(DS.colors.bg.surface) }];
  if (opts.shadow !== false) {
    frame.effects = [{
      type: "DROP_SHADOW",
      color: { r: 0, g: 0, b: 0, a: 0.07 },
      offset: { x: 0, y: 4 },
      radius: 6,
      visible: true,
      blendMode: "NORMAL",
    }];
  }
  return frame;
}

// ─── 텍스트 생성 헬퍼 ─────────────────────────────────
async function makeText(chars, fontSize, fontWeight, colorHex) {
  var style = fontWeight >= 700 ? "Bold" : fontWeight >= 600 ? "Semi Bold" : fontWeight >= 500 ? "Medium" : "Regular";
  var text = figma.createText();
  text.fontName = { family: "Inter", style: style };
  text.fontSize = fontSize || 14;
  text.characters = String(chars);
  text.fills = [{ type: "SOLID", color: hex(colorHex) }];
  return text;
}

// ─── Fill 적용 ────────────────────────────────────────
function applyFills(node, fills, fallbackColor) {
  if (fills && fills.length > 0) {
    node.fills = fills.map(function (f) { return { type: f.type, color: f.color }; });
  } else if (fallbackColor) {
    node.fills = [{ type: "SOLID", color: fallbackColor }];
  }
}

// ─── Hex to RGB ───────────────────────────────────────
function hex(hexStr) {
  if (!hexStr) return { r: 0, g: 0, b: 0 };
  var result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hexStr);
  if (!result) return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(result[1], 16) / 255,
    g: parseInt(result[2], 16) / 255,
    b: parseInt(result[3], 16) / 255,
  };
}

// ─── 폰트 사전 로드 ───────────────────────────────────
async function preloadFonts() {
  var fonts = [
    { family: "Inter", style: "Regular" },
    { family: "Inter", style: "Medium" },
    { family: "Inter", style: "Semi Bold" },
    { family: "Inter", style: "Bold" },
  ];
  for (var i = 0; i < fonts.length; i++) {
    await figma.loadFontAsync(fonts[i]);
  }
}

// ─── 기본 디자인 시스템 fallback ──────────────────────
function defaultDS() {
  return {
    colors: {
      brand: { primary: "#2563EB" },
      bg: { surface: "#FFFFFF", muted: "#F9FAFB", accent: "#EFF6FF" },
      text: { primary: "#111827", secondary: "#6B7280", inverse: "#FFFFFF" },
      border: { default: "#E5E7EB" },
      status: { positive: "#10B981", negative: "#EF4444" },
    },
    spacing: { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32 },
    typography: {
      heading: {
        xl: { fontSize: 30, fontWeight: 700 },
        lg: { fontSize: 24, fontWeight: 700 },
        md: { fontSize: 20, fontWeight: 600 },
        sm: { fontSize: 16, fontWeight: 600 },
      },
      body: {
        md: { fontSize: 14, fontWeight: 400 },
        sm: { fontSize: 12, fontWeight: 400 },
      },
    },
    radius: { sm: 4, md: 8, lg: 12, xl: 16 },
    grid: { columns: 12, gutter: 16, margin: 24 },
  };
}
