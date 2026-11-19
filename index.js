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
  return {
    name: data.name,
    contacts: data.contacts,
    education: data.education,
    certifications: resolveByIndex(data.certifications, profile.certifications, "certification"),
    role: profile.role !== undefined ? profile.role : data.role,
    about: profile.about !== undefined ? profile.about : data.about,
    tech_skills: resolveSkillsByName(data.tech_skills, profile.tech_skills),
    programming: resolveSkillsByName(data.programming, profile.programming),
    side_skills: profile.side_skills !== undefined ? profile.side_skills : data.side_skills,
    experiences: resolveByIndex(data.experiences, profile.experiences, "experience")
  };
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

  renderCV(buildProfileContext(data, profileKey));
  layoutPages();

  $(".profile-tab").each(function () {
    var active = $(this).attr("data-profile") === profileKey;
    $(this)
      .toggleClass("active", active)
      .attr("aria-selected", active ? "true" : "false");
  });

  var hash = profileKeyToHash(profileKey);
  if (window.location.hash.replace(/^#/, "") !== hash) {
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, "", "#" + hash);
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
  // Web fonts load after first paint and can change text height, so re-measure.
  $(window).on("load", layoutPages);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(layoutPages);
  }

  // Prefer data.json when served over HTTP; fall back to the inline CV_DATA
  // (data.js) when fetch is unavailable or blocked (e.g. file://).
  $.getJSON("data.json")
    .done(function (data) {
      initProfileSelector(data);
    })
    .fail(function () {
      console.warn("CV: could not load data.json, falling back to inline CV_DATA");
      if (typeof CV_DATA === "undefined" || !CV_DATA) {
        console.error("CV: no fallback data available");
        return;
      }
      initProfileSelector(CV_DATA);
    });
});
