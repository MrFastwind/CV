// CV rendering engine (requires jQuery + Handlebars, then data.js + templates.js)
//
// data.json layout:
//   - shared scalars/lists at top level (name, contacts, tech_skills, ...)
//   - "profiles": one entry per selectable CV version, each with:
//       label          -> tab label
//       role, about    -> scalar/paragraph copy for the profile
//       experiences,
//       certifications -> arrays of INDEXES into the shared lists of the same name
//       tech_skills,
//       programming    -> arrays of skill NAMES into the shared lists
//       side_skills    -> array of plain strings (used as-is)
//   Omitted per-profile keys fall back to the shared top-level values.

Handlebars.registerHelper("join", function (arr) {
  return (arr || []).join(", ");
});

// Shared skill entries + profile list of names -> resolved entries (profile order)
function resolveSkillsByName(shared, names) {
  if (!names) return shared;
  return names
    .map(function (name) {
      var found = (shared || []).filter(function (s) {
        return s.name === name;
      })[0];
      if (!found) console.warn("CV: unknown skill name '" + name + "'");
      return found;
    })
    .filter(Boolean);
}

// Shared list + profile list of indexes -> resolved entries (profile order)
function resolveByIndex(shared, indexes, label) {
  if (!indexes) return shared;
  return indexes
    .map(function (i) {
      var entry = (shared || [])[i];
      if (entry === undefined) console.warn("CV: " + label + " index out of range: " + i);
      return entry;
    })
    .filter(Boolean);
}

// Merge the shared data with one profile into a flat render context.
// Keys the profile does not override fall back to the shared values.
function buildProfileContext(data, profileKey) {
  var profile = data.profiles[profileKey] || {};
  var settings = data.settings || {};
  return {
    name: data.name,
    contacts: data.contacts,
    education: (data.education || []).map(function (entry, index) {
      var selection = profile.coursework && profile.coursework[index];
      if (selection === undefined) return entry;
      return Object.assign({}, entry, {
        coursework: resolveByIndex(entry.coursework, selection, "coursework " + index)
      });
    }),
    certifications: resolveByIndex(data.certifications, profile.certifications, "certification"),
    role: profile.role !== undefined ? profile.role : data.role,
    about: profile.about !== undefined ? profile.about : data.about,
    summary: profile.summary !== undefined ? profile.summary : data.summary,
    footer: profile.footer !== undefined ? profile.footer : data.footer,
    projects: settings.show_projects === false
      ? []
      : resolveByIndex(data.projects, profile.projects, "project"),
    tech_skills: resolveSkillsByName(data.tech_skills, profile.tech_skills),
    programming: resolveSkillsByName(data.programming, profile.programming),
    side_skills: profile.side_skills !== undefined ? profile.side_skills : data.side_skills,
    experiences: resolveByIndex(data.experiences, profile.experiences, "experience")
  };
}

// Display state (layout / style / page) -------------------
var DISPLAY_DEFAULTS = { layout: "sidebar", style: "classic", page: "a4" };
var DISPLAY_ALLOWED = {
  layout: ["sidebar", "jakes"],
  style: ["classic", "modern", "compact"],
  page: ["a4", "letter"]
};

var cvState = {
  data: null,
  profileKey: null,
  context: null,
  layout: DISPLAY_DEFAULTS.layout,
  style: DISPLAY_DEFAULTS.style,
  page: DISPLAY_DEFAULTS.page
};

// URL query wins over localStorage, which wins over defaults.
function loadDisplayOptions() {
  var stored = {};
  try {
    stored = JSON.parse(window.localStorage.getItem("cv-display") || "{}");
  } catch (e) {
    stored = {};
  }
  var params = new URLSearchParams(window.location.search);
  Object.keys(DISPLAY_ALLOWED).forEach(function (key) {
    var value = params.get(key) || stored[key];
    if (DISPLAY_ALLOWED[key].indexOf(value) !== -1) cvState[key] = value;
  });
}

function persistDisplayOptions() {
  try {
    window.localStorage.setItem(
      "cv-display",
      JSON.stringify({ layout: cvState.layout, style: cvState.style, page: cvState.page })
    );
  } catch (e) {
    /* private mode / storage disabled: URL still carries the state */
  }
  if (window.history && window.history.replaceState) {
    var url = new URL(window.location.href);
    Object.keys(DISPLAY_ALLOWED).forEach(function (key) {
      url.searchParams.set(key, cvState[key]);
    });
    window.history.replaceState(null, "", url.pathname + "?" + url.searchParams.toString() + url.hash);
  }
}

// Shared data -> shape expected by the jakes* Handlebars partials.
function contactView(contact) {
  var url = null;
  var text = contact.value;
  if (contact.type === "email") url = "mailto:" + contact.value;
  else if (contact.type === "linkedin") {
    url = "https://www.linkedin.com/" + contact.value;
    text = "linkedin.com/" + contact.value.replace(/^\/+/, "");
  } else if (contact.type === "github") {
    url = /^https?:\/\//.test(contact.value)
      ? contact.value
      : "https://" + contact.value.replace(/^\/+/, "");
  }
  return { text: text, url: url, type: contact.type };
}

function buildJakesContext(context) {
  var contactOrder = { email: 0, linkedin: 1, github: 2, location: 3 };
  var contacts = (context.contacts || [])
    .filter(function (c) {
      // The sidebar shows "shared via e-mail"; the ATS bar needs real values only.
      return !(c.type === "phone" && /shared/i.test(c.value));
    })
    .map(contactView)
    .sort(function (a, b) {
      return (contactOrder[a.type] === undefined ? 9 : contactOrder[a.type]) -
        (contactOrder[b.type] === undefined ? 9 : contactOrder[b.type]);
    });

  return {
    name: context.name,
    role: context.role,
    summary: context.summary || "",
    footer: context.footer,
    contacts: contacts,
    education: (context.education || []).map(function (e) {
      return {
        institution: e.institution,
        degree: e.title,
        period: e.period,
        location: e.location || "",
        coursework: Array.isArray(e.coursework) ? e.coursework.join(", ") : (e.coursework || "")
      };
    }),
    experiences: (context.experiences || []).map(function (e) {
      return {
        role: e.position,
        company: e.company,
        period: e.period,
        location: e.location || "",
        description: e.description || "",
        bullets: e.points || [],
        skills: (e.skills || []).join(", ")
      };
    }),
    projects: (context.projects || []).map(function (p) {
      return {
        title: p.title,
        stack: p.stack || "",
        period: p.period || "",
        bullets: p.points || [],
        link: p.link || ""
      };
    }),
    techSkills: (context.programming || []).concat(context.tech_skills || []).map(function (skill) {
      return {
        name: skill.name,
        years: String(skill.years || "").replace(/\s*years?$/i, "y")
      };
    })
  };
}

function createJakesPage() {
  var page = document.createElement("div");
  page.className = "jakes-page";
  var content = document.createElement("div");
  content.className = "jakes-content";
  page.appendChild(content);

  var partial = Handlebars.partials.jakesFooter;
  var footerHtml;
  if (partial) {
    footerHtml = typeof partial === "function"
      ? partial(cvState.context || {})
      : Handlebars.compile(partial)(cvState.context || {});
  } else {
    var footerText = (cvState.context && cvState.context.footer) ||
      "I authorize the processing of personal data present in the CV according to the Regulation of the European Parliament (GDPR) 679/2016";
    footerHtml = '<footer class="jakes-footer"><p><i>' + footerText + '</i></p></footer>';
  }
  var temp = document.createElement("div");
  temp.innerHTML = footerHtml;
  var footer = temp.firstElementChild;
  page.appendChild(footer);

  return { page: page, content: content, footer: footer };
}

function renderJakes() {
  if (!cvState.context) return;
  var root = document.getElementById("jakes-pages");
  if (!root) return;

  var partial = Handlebars.partials.jakesResume;
  var output = typeof partial === "function"
    ? partial(buildJakesContext(cvState.context))
    : Handlebars.compile(partial)(buildJakesContext(cvState.context));

  var source = document.createElement("div");
  source.className = "jakes-content";
  source.innerHTML = output;

  paginateJakes(root, source);
  measureJakesFit();
}

// Flow the rendered resume into as many fixed-size sheets as it needs. Blocks
// are moved whole (entries, skill rows), so a line is never cut in half; a
// section that spans pages repeats its heading on the next sheet.
function paginateJakes(root, source) {
  root.innerHTML = "";

  var first = createJakesPage();
  root.appendChild(first.page);
  var current = first.content;

  var style = window.getComputedStyle(first.page);
  var footerEl = first.page.querySelector(".jakes-footer");
  var footerHeight = footerEl ? footerEl.getBoundingClientRect().height : 0;
  var available = first.page.clientHeight -
    parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - footerHeight;

  function fits() {
    return current.getBoundingClientRect().height <= available + 0.5;
  }

  function nextPage() {
    var created = createJakesPage();
    root.appendChild(created.page);
    current = created.content;
  }

  var blocks = [];
  Array.prototype.forEach.call(source.children, function (child) {
    if (child.tagName === "MAIN") {
      Array.prototype.push.apply(blocks, Array.prototype.slice.call(child.children));
    } else {
      blocks.push(child);
    }
  });

  if (!(available > 0)) {
    // The layout is hidden and has no metrics; keep the content in one sheet.
    current.appendChild(source);
    return;
  }

  function placeWhole(block) {
    current.appendChild(block);
    if (fits()) return true;
    current.removeChild(block);
    nextPage();
    current.appendChild(block);
    return fits();
  }

  function flowSection(section) {
    var heading = section.querySelector("h2");
    var body = null;
    Array.prototype.forEach.call(section.children, function (child) {
      if (!body && child !== heading) body = child;
    });

    var units = [];
    var wrapperTag = null;
    var wrapperClass = "";
    if (body && body.children.length > 1 &&
        (body.classList.contains("jake-list") ||
         body.classList.contains("summary-text"))) {
      wrapperTag = body.tagName;
      wrapperClass = body.className;
      units = Array.prototype.slice.call(body.children);
    } else if (body) {
      units = [body];
    }

    var sectionEl = null;
    var wrapperEl = null;

    function ensureSection() {
      if (sectionEl && sectionEl.parentNode === current) return;
      sectionEl = document.createElement(section.tagName);
      if (section.className) sectionEl.className = section.className;
      if (heading) sectionEl.appendChild(heading.cloneNode(true));
      if (wrapperTag) {
        wrapperEl = document.createElement(wrapperTag);
        if (wrapperClass) wrapperEl.className = wrapperClass;
        sectionEl.appendChild(wrapperEl);
      } else {
        wrapperEl = sectionEl;
      }
      current.appendChild(sectionEl);
    }

    function dropIfEmpty() {
      if (!sectionEl || sectionEl.parentNode !== current) return;
      if (wrapperTag) {
        if (wrapperEl && wrapperEl.children.length === 0) {
          current.removeChild(sectionEl);
          sectionEl = null;
          wrapperEl = null;
        }
      } else if (sectionEl.children.length <= 1) {
        current.removeChild(sectionEl);
        sectionEl = null;
        wrapperEl = null;
      }
    }

    function tryPlace(unit) {
      ensureSection();
      var host = wrapperTag ? wrapperEl : sectionEl;
      host.appendChild(unit);
      if (fits()) return true;
      host.removeChild(unit);
      dropIfEmpty();
      return false;
    }

    units.forEach(function (unit) {
      if (tryPlace(unit)) return;
      nextPage();
      if (tryPlace(unit)) return;
      // A single unit taller than a whole page: keep it rather than lose it.
      ensureSection();
      (wrapperTag ? wrapperEl : sectionEl).appendChild(unit);
    });
  }

  blocks.forEach(function (block) {
    if (block.classList && block.classList.contains("resume-section")) {
      flowSection(block);
    } else {
      placeWhole(block);
    }
  });
}

// Screen-only page usage indicator for the ATS layout.
function measureJakesFit() {
  var badge = document.getElementById("fit-status");
  if (!badge) return;

  if (cvState.layout !== "jakes") {
    badge.hidden = true;
    return;
  }

  var root = document.getElementById("jakes-pages");
  var pages = root ? root.querySelectorAll(".jakes-page") : [];
  if (!pages.length) return;

  var last = pages[pages.length - 1];
  var content = last.querySelector(".jakes-content");
  var footerEl = last.querySelector(".jakes-footer");
  var footerHeight = footerEl ? footerEl.getBoundingClientRect().height : 0;
  var style = window.getComputedStyle(last);
  var available = last.clientHeight -
    parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - footerHeight;
  var used = content.getBoundingClientRect().height;
  var overflow = used > available + 1;
  var pct = available > 0 ? Math.round((used / available) * 100) : 0;

  badge.hidden = false;
  badge.classList.toggle("is-over", overflow);
  if (overflow) {
    badge.textContent = "Overflow: " + Math.ceil(used - available) + "px past one page";
  } else if (pages.length > 1) {
    badge.textContent = pages.length + " pages \u00b7 " + pct + "% used on page " + pages.length;
  } else {
    badge.textContent = "1 page \u00b7 " + pct + "% used";
  }
}

function applyDisplayOptions(render) {
  document.body.setAttribute("data-layout", cvState.layout);
  document.body.setAttribute("data-style", cvState.style);
  document.body.setAttribute("data-page", cvState.page);

  var sidebar = document.getElementById("layout-sidebar");
  var jakes = document.getElementById("layout-jakes");
  if (sidebar) sidebar.hidden = cvState.layout !== "sidebar";
  if (jakes) jakes.hidden = cvState.layout !== "jakes";

  var pageSelect = document.getElementById("page-select");
  if (pageSelect) {
    var ats = cvState.layout === "jakes";
    pageSelect.disabled = !ats;
    pageSelect.title = ats ? "Page size for the ATS layout" : "Available in the ATS layout";
  }

  var styleSelect = document.getElementById("style-select");
  if (styleSelect) {
    var atsStyle = cvState.layout === "jakes";
    styleSelect.disabled = !atsStyle;
    styleSelect.title = atsStyle
      ? "Typography for the ATS layout"
      : "Available in the ATS layout";
  }

  persistDisplayOptions();
  measureJakesFit();

  if (!render) return;
  if (cvState.layout === "jakes") renderJakes();
  else if (cvState.data) layoutPages();
}

function initDisplayOptions() {
  loadDisplayOptions();

  $("#layout-select").val(cvState.layout);
  $("#style-select").val(cvState.style);
  $("#page-select").val(cvState.page);

  $("#layout-select").on("change", function () {
    cvState.layout = this.value;
    applyDisplayOptions(true);
  });
  $("#style-select").on("change", function () {
    cvState.style = this.value;
    applyDisplayOptions(true);
  });
  $("#page-select").on("change", function () {
    cvState.page = this.value;
    applyDisplayOptions(true);
  });
  $("#print-button").on("click", function () {
    window.print();
  });

  applyDisplayOptions(false);
}

// Render the whole page from a single flat data object.
function renderCV(data) {
  // Mount points for single scalar fields, e.g. <h1 data-field="name"></h1>
  $("[data-field]").each(function () {
    var $el = $(this);
    var value = data[$el.data("field")];
    if (value !== undefined) $el.text(value);
  });

  // List mount points:
  //   data-partial="contacts"      -> partial to render
  //   data-key="contacts"          -> data[key] passed as context
  //   data-tag="smallText" ("")    -> optional wrapper class around the list
  $("[data-partial]").each(function () {
    var $el = $(this);
    var partial = $el.data("partial");
    var key = $el.data("key") || partial;
    var context = data[key];

    if (context === undefined) {
      console.warn("CV: no data for key '" + key + "'");
      return;
    }

    var template = Handlebars.compile(Handlebars.partials[partial]);
    var output = template(context);

    if ($el.data("tag")) {
      // Empty first: renderCV() runs again on every profile switch
      $el.empty().append('<div class="smallText"></div>');
      $el.children(".smallText").html(output);
    } else {
      $el.html(output);
    }
  });
}

// Page fitting --------------------------------------------
// Experiences live on the first A4 page; certifications normally get their own
// second page. When both fit together, move certifications onto the first page
// and hide the second one so the CV prints as a single page.
function layoutPages() {
  // The ATS layout has its own single page and never moves certifications.
  if (cvState.layout === "jakes") return;

  var section = document.getElementById("certifications-section");
  if (!section) return;

  var page1 = document.getElementById("page-main");
  var page2 = document.getElementById("page-certifications");
  var slot = document.getElementById("cert-slot-page1");
  var panel2 = page2.querySelector(".rightPanel");
  var footer2 = panel2.querySelector(".footer");

  // Always start from the safe two-page arrangement before measuring.
  page2.style.display = "";
  section.style.display = "";
  if (section.parentNode !== panel2) panel2.insertBefore(section, footer2);

  // Nothing to show: no second page either.
  if (!section.querySelectorAll("ul li").length) {
    section.style.display = "none";
    page2.style.display = "none";
    return;
  }

  // Try merging onto the first page, then check for overflow.
  slot.appendChild(section);

  var panel1 = page1.querySelector(".rightPanel");
  var fits = panel1.scrollHeight <= panel1.clientHeight + 2;

  if (fits) {
    page2.style.display = "none";
  } else {
    panel2.insertBefore(section, footer2);
  }
}

// Profile selector ---------------------------------------
// The tab keys are the profile keys; the URL hash uses dashes
// (#it-operator) while JSON uses underscores ("it_operator").
function profileKeyToHash(key) {
  return String(key).replace(/_/g, "-");
}

function hashToProfileKey(hash) {
  return String(hash).replace(/-/g, "_");
}

// Render the profile and keep tabs + URL hash in sync.
function selectProfile(data, profileKey) {
  if (!data.profiles[profileKey]) {
    console.warn("CV: unknown profile '" + profileKey + "'");
    return;
  }

  cvState.data = data;
  cvState.profileKey = profileKey;
  cvState.context = buildProfileContext(data, profileKey);

  renderCV(cvState.context);
  if (cvState.layout === "jakes") renderJakes();
  else layoutPages();

  $(".profile-tab").each(function () {
    var active = $(this).attr("data-profile") === profileKey;
    $(this)
      .toggleClass("active", active)
      .attr("aria-selected", active ? "true" : "false");
  });

  var hash = profileKeyToHash(profileKey);
  if (window.location.hash.replace(/^#/, "") !== hash) {
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search + "#" + hash);
    } else {
      window.location.hash = hash;
    }
  }
}

// Build the tab bar from data.profiles and render the initial profile.
function initProfileSelector(data) {
  var $bar = $(".profile-selector");
  var keys = data && data.profiles ? Object.keys(data.profiles) : [];

  if (!keys.length) {
    $bar.hide();
    return;
  }

  keys.forEach(function (key) {
    $("<button type='button' class='profile-tab' role='tab'></button>")
      .attr("data-profile", key)
      .text(data.profiles[key].label || key)
      .appendTo($bar);
  });

  $bar.on("click", ".profile-tab", function () {
    selectProfile(data, $(this).attr("data-profile"));
  });

  // Manual hash edits / back-forward
  $(window).on("hashchange", function () {
    var key = hashToProfileKey(window.location.hash.replace(/^#/, ""));
    if (data.profiles[key]) selectProfile(data, key);
  });

  var initial = hashToProfileKey(window.location.hash.replace(/^#/, ""));
  if (!data.profiles[initial]) initial = keys[0];
  selectProfile(data, initial);
}

$(function () {
  // Web fonts load after first paint and can change text height, so re-flow.
  $(window).on("load", function () {
    if (cvState.layout === "jakes") renderJakes();
    else layoutPages();
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      if (cvState.layout === "jakes") renderJakes();
      else layoutPages();
    });
  }

  var resizeTimer;
  $(window).on("resize", function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      if (cvState.layout === "jakes") renderJakes();
      else measureJakesFit();
    }, 120);
  });

  // Prefer data.json when served over HTTP; fall back to the inline CV_DATA
  // (data.js) when fetch is unavailable or blocked (e.g. file://).
  $.getJSON("data.json")
    .done(function (data) {
      initDisplayOptions();
      initProfileSelector(data);
    })
    .fail(function () {
      console.warn("CV: could not load data.json, falling back to inline CV_DATA");
      if (typeof CV_DATA === "undefined" || !CV_DATA) {
        console.error("CV: no fallback data available");
        return;
      }
      initDisplayOptions();
      initProfileSelector(CV_DATA);
    });
});
