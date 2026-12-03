// Handlebars templates. Each partial receives the raw array from CV_DATA[key]
// and iterates with {{#each this}}. Class structure/nesting matches the
// original static HTML so the existing CSS applies unchanged.

// Contact type -> FontAwesome icon class
Handlebars.registerHelper("icon", function (type) {
  var icons = {
    email: "fa-envelope",
    phone: "fa-phone",
    location: "fa-map-marker",
    linkedin: "fa-linkedin-square",
    github: "fa-github"
  };
  return icons[type] || "fa-circle";
});

// Contact type + value -> href (null means "no link")
Handlebars.registerHelper("href", function (type, value) {
  if (type === "email") return "mailto:" + value;
  if (type === "linkedin") return "https://www.linkedin.com/" + value;
  if (type === "github") {
    return /^https?:\/\//.test(value) ? value : "https://" + value.replace(/^\/+/, "");
  }
  return null;
});

// Contact list ------------------------------------------
Handlebars.registerPartial(
  "contacts",
  '{{#each this}}' +
    '<p>' +
    '<i class="fa {{icon type}} contactIcon" aria-hidden="true"></i>' +
    '{{#if (href type value)}}<a href="{{href type value}}">{{value}}</a>{{else}}{{value}}{{/if}}' +
    '</p>' +
    '{{/each}}'
);

// About paragraphs (renders HTML tags - triple-stash is intentional)
Handlebars.registerPartial(
  "about",
  '{{#each this}}<p>{{{this}}}</p>{{/each}}'
);

// Skill list (tech_skills / programming) ----------------
Handlebars.registerPartial(
  "skillList",
  '{{#each this}}' +
    '<div class="skill">' +
    '<div><span>{{name}}</span></div>' +
    '<div class="yearsOfExperience"><span>{{years}}</span></div>' +
    '</div>' +
    '{{/each}}'
);

// Side skills (plain <p> list) --------------------------
Handlebars.registerPartial(
  "sideSkills",
  '{{#each this}}<p>{{this}}</p>{{/each}}'
);

// Education ----------------------------------------------
Handlebars.registerPartial(
  "education",
  '{{#each this}}' +
    '<div class="smallText sub-item">' +
    '<p class="bolded white">{{title}}</p>' +
    '<p>{{institution}}</p>' +
    '<p>{{period}}</p>' +
    '</div>' +
    '{{/each}}'
);

// Experiences --------------------------------------------
Handlebars.registerPartial(
  "experiences",
  '{{#each this}}' +
    '<li>' +
    '<div class="jobPosition">' +
    '<span class="bolded">{{position}}</span>' +
    '<span>{{period}}</span>' +
    '</div>' +
    '<div class="projectName bolded"><span>{{company}}</span></div>' +
    '<div class="smallText">' +
    '<p>{{description}}</p>' +
    '<ul>{{#each points}}<li>{{this}}</li>{{/each}}</ul>' +
    '<p><span class="bolded">Skills:</span> {{join skills}}</p>' +
    '</div>' +
    '</li>' +
    '{{/each}}'
);

// Certifications ----------------------------------------
Handlebars.registerPartial(
  "certifications",
  '{{#each this}}' +
    '<li>' +
    '<div class="jobPosition">' +
    '<span class="bolded">{{title}}</span>' +
    '<span>{{date}}</span>' +
    '</div>' +
    '<div class="projectName bolded"><span>{{institution}}</span></div>' +
    '<div class="smallText">' +
    '<p>{{description}}</p>' +
    '<ul>{{#each points}}<li>{{this}}</li>{{/each}}</ul>' +
    '</div>' +
    '</li>' +
    '{{/each}}'
);

// ===========================================================================
// ATS single-column layout (Jake's Resume style)
// Partial data is normalised in index.js -> buildJakesContext()
// ===========================================================================

Handlebars.registerPartial(
  "jakesContacts",
  '{{#each this}}{{#unless @first}}<span class="contact-sep">|</span>{{/unless}}' +
    '{{#if url}}<a href="{{url}}" target="_blank" rel="noopener">{{text}}</a>{{else}}<span>{{text}}</span>{{/if}}' +
    '{{/each}}'
);

Handlebars.registerPartial(
  "jakesEducation",
  '<ul class="jake-list">{{#each this}}' +
    '<li class="jake-entry">' +
    '<div class="jake-row-top">' +
    '<span class="jake-title">{{institution}}</span>' +
    '{{#if location}}<span class="jake-location">{{location}}</span>{{/if}}' +
    '</div>' +
    '<div class="jake-row-sub">' +
    '<span class="jake-subtitle">{{degree}}</span>' +
    '<span class="jake-date">{{period}}</span>' +
    '</div>' +
    '{{#if coursework}}<div class="jake-tech-line"><strong>Coursework:</strong> {{coursework}}</div>{{/if}}' +
    '</li>{{/each}}</ul>'
);

Handlebars.registerPartial(
  "jakesExperiences",
  '{{#each this}}' +
    '<li class="jake-entry">' +
    '<div class="jake-row-top">' +
    '<span class="jake-title">{{role}}</span>' +
    '<span class="jake-date">{{period}}</span>' +
    '</div>' +
    '<div class="jake-row-sub">' +
    '<span class="jake-subtitle">{{company}}</span>' +
    '{{#if location}}<span class="jake-location">{{location}}</span>{{/if}}' +
    '</div>' +
    '{{#if description}}<p class="jake-description">{{description}}</p>{{/if}}' +
    '{{#if bullets}}<ul class="jake-bullets">{{#each bullets}}<li>{{{this}}}</li>{{/each}}</ul>{{/if}}' +
    '{{#if skills}}<div class="jake-tech-line"><strong>Technologies:</strong> {{skills}}</div>{{/if}}' +
    '</li>{{/each}}'
);

Handlebars.registerPartial(
  "jakesProjects",
  '{{#each this}}' +
    '<li class="jake-entry">' +
    '<div class="jake-row-top">' +
    '<span class="jake-title">{{title}}{{#if stack}} <span class="jake-stack">| {{stack}}</span>{{/if}}</span>' +
    '<span class="jake-date">{{period}}</span>' +
    '</div>' +
    '{{#if bullets}}<ul class="jake-bullets">{{#each bullets}}<li>{{{this}}}</li>{{/each}}</ul>{{/if}}' +
    '{{#if link}}<div class="jake-tech-line"><a href="{{link}}">{{link}}</a></div>{{/if}}' +
    '</li>{{/each}}'
);

Handlebars.registerPartial(
  "jakesTechSkills",
  '{{#each this}}' +
    '<span class="tech-skill">{{name}}{{#if years}} <span class="tech-years">{{years}}</span>{{/if}}</span>' +
    '{{#unless @last}}<span class="tech-sep">&middot;</span>{{/unless}}' +
    '{{/each}}'
);

Handlebars.registerPartial(
  "jakesFooter",
  '<footer class="jakes-footer">' +
    '<p><i>{{#if footer}}{{footer}}{{else}}I authorize the processing of personal data present in the CV according to the Regulation of the European Parliament (GDPR) 679/2016{{/if}}</i></p>' +
  '</footer>'
);

Handlebars.registerPartial(
  "jakesResume",
  '<header class="resume-header">' +
    '<h1>{{name}}</h1>' +
    '<div class="role-line">{{role}}</div>' +
    '<div class="contact-bar">{{> jakesContacts contacts}}</div>' +
    '</header>' +
    '<main class="resume-body">' +
    '{{#if summary}}<section class="resume-section"><h2>Summary</h2>' +
    '<div class="summary-text"><p>{{summary}}</p></div></section>{{/if}}' +
    '{{#if techSkills.length}}<section class="resume-section"><h2>Technical Skills</h2>' +
    '<div class="tech-skills-inline">{{> jakesTechSkills techSkills}}</div></section>{{/if}}' +
    '<section class="resume-section"><h2>Education</h2>{{> jakesEducation education}}</section>' +
    '<section class="resume-section"><h2>Experience</h2>' +
    '<ul class="jake-list">{{> jakesExperiences experiences}}</ul></section>' +
    '{{#if projects.length}}<section class="resume-section"><h2>Technical Projects</h2>' +
    '<ul class="jake-list">{{> jakesProjects projects}}</ul></section>{{/if}}' +
    '</main>'
);
