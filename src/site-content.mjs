import { readFileSync } from 'node:fs';
import { testimonials } from './content/testimonials.js';
import { donationPresets, getMonthlyImpact } from './content/donation-options.js';
import { aboutCopy, missionCopy, programmeIntro, programmeCopy, programmeClosing, involvementIntro, involvementCopy, supportCopy } from './content/approved-copy.mjs';

export const arrow = '<svg class="arrow-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg>';
export const flower = '<svg class="flower" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="17" stroke-linecap="round" aria-hidden="true"><path d="M50 12v76M12 50h76M23 23l54 54M23 77l54-54"/></svg>';
const brand = '<span class="brand-mark" aria-hidden="true"></span>';
export const navigation = [
  ['index.html', 'Home'],
  ['about-us.html', 'About Us'],
  ['our-programs.html', 'Our Programmes'],
  ['events.html', 'Events'],
  ['join-community.html', 'Join our community'],
  ['get-involved.html', 'Get Involved'],
  ['contact-us.html', 'Contact Us'],
];
const link = (url, text, classes = 'button lime') => `<a class="${classes}" href="${url}">${text} ${arrow}</a>`;
const contactLink = (topic, label, classes) => link(`contact-us.html?topic=${topic}`, label, classes);
const breadcrumb = title => `<nav class="breadcrumb" aria-label="Breadcrumb"><a href="index.html">Home</a><span aria-hidden="true">/</span><span aria-current="page">${title}</span></nav>`;
const paragraphs = (copy, classes = '') => copy.map(text => `<p${classes ? ` class="${classes}"` : ''}>${text}</p>`).join('');
const introPhoto = (file, width, height) => `<img class="page-intro-photo" src="/images/page-headers/${file}" alt="" aria-hidden="true" width="${width}" height="${height}" fetchpriority="high" decoding="async"/>`;
const intro = (label, title, description, name, photo = '') => {
  const content = `${breadcrumb(name)}<h1>${title}</h1>${paragraphs(Array.isArray(description) ? description : [description], 'page-description')}`;
  return `<section class="page-intro section${photo ? ' page-intro--photo' : ''}">${photo ? `${photo}<div class="page-intro-content">${content}</div>` : content}</section>`;
};
const supportFeature = `<section class="support-feature section"><div class="support-number"><strong>£35<span>/ month</span></strong><span class="support-number-caption">A little support.<br><em>A stronger start.</em></span></div><div><h2>Your support.<br><em>Her next step.</em></h2><p>For £35 a month, you can support a woman to attend fitness classes for a month. Help remove a financial barrier and create space for confidence, connection and wellbeing.</p>${link('support-our-work.html', 'Support Our Work')}</div></section>`;
const programmeArtwork = (id, alt) => `<img class="programme-artwork" src="/images/programme-${id}.png" alt="${alt}" width="${id==='movement'?1122:2000}" height="${id==='movement'?1402:2000}" loading="lazy" decoding="async"/>`;
const programmes = [
  {id:'movement', title:'Movement', caption:'Find your feel-good.', description:'Pilates, yoga, Zumba, strength training, dance and fitness to build confidence and support physical and mental wellbeing.', detail:programmeCopy.movement, topic:'movement', art:programmeArtwork('movement', 'Women flexing their arms in an illustration of strength and community.')},
  {id:'workshops', title:'Workshops', caption:'Your voice belongs here.', description:"Women's health, financial education, personal development and life skills. Practical knowledge to make informed decisions.", detail:programmeCopy.workshops, topic:'workshops', art:programmeArtwork('workshops', 'Women arranging flowers alongside colourful arts and crafts.')},
  {id:'creative', title:'Creative', caption:'Make something. Find connection.', description:'Painting, flower arranging, crocheting, knitting and hands-on experiences to explore new interests and build friendships.', detail:programmeCopy.creative, topic:'creative', art:programmeArtwork('creative', 'A woman meditating beside a hand holding a paintbrush.')},
  {id:'retreats', title:'Retreats', caption:'Make space for yourself.', description:'Thoughtfully curated wellbeing experiences to recharge, reflect and restore balance through movement, nature and connection.', detail:programmeCopy.retreats, topic:'retreats', art:programmeArtwork('retreats', 'A portrait surrounded by flowers, representing rest and wellbeing.')},
];
const programmeCards = programmes.map(p => `<article class="programme-card ${p.id}"><a class="programme-image-link" href="our-programs.html#${p.id}" aria-label="Explore ${p.title.toLowerCase()}"><div class="card-art programme-art" aria-hidden="true">${p.art}</div></a><div class="card-body"><h3>${p.title}</h3><p>${p.description}</p></div></article>`).join('');

const escapeText = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const carouselArrow = '<svg class="arrow-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 12h16M13 5l7 7-7 7"/></svg>';
const testimonialCarousel = `<section class="testimonials section" data-testimonial-carousel role="region" aria-roledescription="carousel" aria-labelledby="testimonials-title"><div class="testimonial-layout"><div class="testimonial-intro"><h2 id="testimonials-title">Real women.<br><em>Real stories.</em></h2><div class="testimonial-controls"><div class="testimonial-arrows"><button class="testimonial-arrow previous" type="button" data-testimonial-step="-1" aria-label="Previous testimonial">${carouselArrow}</button><button class="testimonial-arrow" type="button" data-testimonial-step="1" aria-label="Next testimonial">${carouselArrow}</button></div><div class="testimonial-dots" aria-label="Choose a testimonial">${testimonials.map((quote, i)=>`<button class="testimonial-dot" type="button" data-testimonial-index="${i}" aria-label="Read testimonial from ${escapeText(quote.name)}" aria-controls="testimonial-slide-${i+1}"${i===0?' aria-current="true"':''}><span aria-hidden="true"></span></button>`).join('')}</div><p class="testimonial-status sr-only" role="status" aria-live="polite" aria-atomic="true">1 of ${testimonials.length} — ${escapeText(testimonials[0].name)}</p></div></div><div class="testimonial-slides">${testimonials.map((quote, i)=>`<figure class="testimonial-slide" id="testimonial-slide-${i+1}" data-testimonial-slide data-author="${escapeText(quote.name)}" data-colour="${quote.colour}" role="group" aria-roledescription="slide" aria-label="${i+1} of ${testimonials.length}"${i===0?'':' hidden'}><span class="testimonial-quote-mark" aria-hidden="true">“</span><blockquote>${paragraphs([escapeText(quote.excerpt)])}</blockquote><figcaption><span class="testimonial-author-line" aria-hidden="true"></span><strong>${escapeText(quote.name)}${quote.role ? ` (${escapeText(quote.role)})` : ''}</strong></figcaption></figure>`).join('')}</div></div></section>`;

const home = readFileSync(new URL('./pages/home-hero.html', import.meta.url),'utf8') + `
${testimonialCarousel}
<section class="about section"><div class="section-label"><span class="small-word">Big dreams.<br><em>Shared beginnings.</em></span></div><div><h2>When women have space,<br><em>possibility grows.</em></h2><div class="about-copy"><p>BOAN is a community-led organisation empowering women through wellbeing, education, creative experiences and meaningful connection. We’re here to build confidence, open doors and make wellbeing feel within reach.</p><p>Cost, confidence, culture or caring responsibilities shouldn’t decide who gets to thrive. We’re working to remove those barriers, with welcoming opportunities shaped by women.</p></div>${link('about-us.html','Meet BOAN','inline-link')}</div></section>
<section class="programmes section"><div class="section-heading"><div><h2>Feel good.<br><em>Grow together.</em></h2></div>${link('our-programs.html','See Our Programmes','inline-link')}</div><div class="programme-grid">${programmeCards}</div></section>
<section class="belonging section"><div class="belonging-art belonging-art--image"><img src="/images/homepage-community-women.png" alt="Four women sitting together inside a pink starburst." width="1254" height="1254" loading="lazy" decoding="async"/></div><div class="belonging-copy"><h2>Bring your story.<br><em>Find your people.</em></h2><p>You don’t need to have it all figured out. Come with your questions, your hopes, your fresh start. There’s more than one way to be part of BOAN.</p>${link('get-involved.html','Find your way in')}<span class="handwritten">There’s room for you. Always.</span></div></section>
${supportFeature}
<section class="faq section"><div><h2>A few questions.<br><em>A warm welcome.</em></h2></div><div class="questions"><details><summary>Who is BOAN for?<span>+</span></summary><p>BOAN is a female-only community interest company for women from different backgrounds, ages and stages of life. We particularly want to reach women who face barriers to mainstream wellbeing and community spaces.</p></details><details><summary>Do I need any experience?<span>+</span></summary><p>No perfect starting point is needed. Explore <a href="our-programs.html">Our Programmes</a> to see what interests you, or visit <a href="contact-us.html">Contact Us</a> to tell us what would help you feel welcome.</p></details><details><summary>How can I help another woman take part?<span>+</span></summary><p>A monthly gift of £35 can support a woman to attend fitness classes for a month. You can explore single and monthly giving on our <a href="support-our-work.html">Support Our Work</a> page.</p></details></div></section>`;

const about = intro('ABOUT US','Women supporting women.<br><em>Stronger together.</em>',aboutCopy[0],'About Us',introPhoto('dead-good-legacies-VBYl6cBAPsA-unsplash.jpg',5483,3084)) + `
<section class="story-section section"><div><h2>A place to belong.<br><em>A future to build.</em></h2></div><div class="prose">${paragraphs(aboutCopy.slice(1, 4))}</div></section>
<section class="community-statement section" aria-label="Our vision"><div class="prose">${paragraphs([aboutCopy[4]])}</div></section>
<section class="mission-section story-section section"><div><h2>Our Mission</h2></div><div class="prose">${paragraphs(missionCopy)}</div></section>
<section class="page-cta section"><h2>Let’s build<br><em>what comes next.</em></h2><div class="cta-actions">${link('our-programs.html','Explore Our Programmes')}${link('get-involved.html','Get Involved','button outline')}</div></section>`;

const programs = intro('EXPERIENCES THAT HELP WOMEN THRIVE.','Our Programmes',programmeIntro,'Our Programmes',introPhoto('jessica-streser-5ai6kpW4NOw-unsplash.jpg',6000,3376)) + `
<nav class="program-jumps" aria-label="Explore programmes">${programmes.map(p=>`<a href="#${p.id}">${p.title}${arrow}</a>`).join('')}</nav>
${programmes.map((p,i)=>`<section class="program-detail section ${p.id}" id="${p.id}" tabindex="-1"><div class="card-art programme-art">${p.art}</div><div><h2>${p.title}</h2>${paragraphs(p.detail, 'detail-description')}${contactLink(p.topic, `Ask about ${p.title.toLowerCase()}`)}</div></section>`).join('')}
<section class="programme-purpose section"><div class="prose">${paragraphs([programmeClosing])}</div></section>
<section class="page-cta section"><h2>What would help<br><em>you take part?</em></h2><p>Programme details, dates and availability will be shared as activities are confirmed. Let us know what interests you and what would make it easier to join in.</p>${link('contact-us.html','Start a conversation')}</section>`;

const involved = intro('YOUR TIME. YOUR IDEAS. YOUR IMPACT.','Get Involved',involvementIntro,'Get Involved',introPhoto('linkedin-sales-solutions-IjkIOe-2fF4-unsplash.jpg',5760,3840)) + `
<section class="involvement-grid section">${involvementCopy.map((role, i) => `<article><h2>${role.title}</h2><p>${role.text}</p>${contactLink(role.topic,role.action,'text-link')}</article>`).join('')}</section>
${supportFeature}
<section class="page-cta section"><h2>Your next step<br><em>can be a conversation.</em></h2><p>Tell us how you’d like to get involved and what matters to you. We’re building this community together.</p><div class="cta-actions">${link('contact-us.html','Contact Us')}${link('our-programs.html','Explore Our Programmes','button outline')}</div></section>`;

const contact = intro('WE’D LOVE TO HEAR FROM YOU.','Let’s start<br><em>a conversation.</em>','Ask about a programme, explore a partnership or tell us how you’d like to take part.','Contact Us') + `
<section class="contact-layout section"><div><h2>A little hello.<br><em>A new beginning.</em></h2><p>Whether you’re taking your first step or bringing an idea to the community, there’s room for your questions.</p><div class="contact-help"><h3>Email us</h3><a class="contact-email" href="mailto:enquiries@boan.uk">enquiries@boan.uk</a></div><div class="contact-help"><h3>Want to support our work?</h3><p>Explore single and monthly giving, including £35 a month to support a woman’s fitness classes for a month.</p>${link('support-our-work.html','See ways to give','inline-link')}</div><div class="contact-help"><h3>Tell us what would help.</h3><p>You can let us know about practical support or adjustments that would make taking part easier for you.</p></div></div>
<form id="contact-form" class="contact-form" name="boan-contact" method="POST" data-netlify="true" netlify-honeypot="bot-field" aria-describedby="contact-guidance">
<input type="hidden" name="form-name" value="boan-contact"/>
<p hidden><label>Leave this field empty<input name="bot-field" tabindex="-1" autocomplete="off"/></label></p>
<p id="contact-guidance" class="contact-guidance">Send us a message. We’d love to hear from you.</p>
<label>Your name<input name="name" autocomplete="name" required maxlength="100"/></label>
<label>Email address<input type="email" name="email" autocomplete="email" required maxlength="254"/></label>
<label>What would you like to talk about?<select name="topic" id="contact-topic"><option value="general">General enquiry</option><option value="events">Events</option><option value="movement">Movement with SNB Hive</option><option value="creative">Creative activities</option><option value="workshops">Workshops &amp; circles</option><option value="retreats">Retreats</option><option value="volunteering">Volunteering</option><option value="partnerships">Partnerships</option><option value="ambassador">Ambassador opportunities</option><option value="support">Supporting BOAN</option></select></label>
<label>Your message<textarea name="message" rows="6" required maxlength="5000"></textarea></label>
<button class="button lime" type="submit">Send message ${arrow}</button><p id="contact-result" role="status" aria-live="polite" aria-atomic="true"></p>
</form></section>`;

const defaultMonthlyImpact = getMonthlyImpact(3500);
const support = `<section class="giving-hero section">${breadcrumb('Support Our Work')}<div class="giving-layout"><div class="giving-story"><h1>Your support.<br><em>Her next step.</em></h1>${paragraphs([supportCopy[0]], 'page-description')}<a class="button lime mobile-giving-jump" href="#donation-form">Choose your gift <span aria-hidden="true">↓</span></a><div class="monthly-impact" id="monthly-impact" aria-live="polite" aria-atomic="true"><span class="impact-flower" aria-hidden="true">${flower}</span><div><strong><span id="monthly-impact-amount">£35 a month.</span><br><span id="monthly-impact-title">${defaultMonthlyImpact.title}</span></strong><p id="monthly-impact-description">${defaultMonthlyImpact.description}</p></div></div>${paragraphs([supportCopy[1]], 'support-statement')}<p class="giving-alternative">Have another way you’d like to help? <a href="get-involved.html">Get Involved ${arrow}</a></p></div><form id="donation-form" class="giving-card" novalidate tabindex="-1"><h2>Choose your gift.</h2><fieldset><legend>How would you like to give?</legend><div class="frequency-options"><label><input type="radio" name="frequency" value="single"/><span>Single donation</span></label><label><input type="radio" name="frequency" value="monthly" checked/><span>Monthly donation</span></label></div></fieldset><fieldset><legend>Choose an amount <span id="amount-period">per month</span></legend><div id="preset-amounts" class="preset-amounts" data-frequency="monthly">${donationPresets.monthly.map(n=>`<label><input type="radio" name="amount" value="${n}"${n===35?' checked':''}/><span>£${n}</span></label>`).join('')}</div></fieldset><label class="custom-amount-label" for="custom-amount">Or enter another amount (£)</label><input type="text" id="custom-amount" name="customAmount" inputmode="decimal" autocomplete="off" placeholder="Your amount" aria-describedby="donation-error" maxlength="12"/><p id="donation-error" class="form-error" role="alert"></p><div class="gift-summary" aria-live="polite" aria-atomic="true"><strong id="gift-summary">£35 every month</strong><p id="gift-impact">${defaultMonthlyImpact.description}</p></div><button class="button lime" type="submit">Review my support ${arrow}</button><p class="preview-note giving-preview">Donation page preview. Online payments are not open yet. No money will be taken.</p></form></div></section>
<section class="values section" aria-label="What your support makes possible"><article><h3>Help remove a barrier.</h3><p>Support more women to take part when cost would otherwise stand in the way.</p></article><article><h3>Encourage a first step.</h3><p>Help women find space to move, build confidence and create healthier routines.</p></article><article><h3>Build something lasting.</h3><p>Support community activities that bring women together and help reduce isolation.</p></article></section>
<section class="faq section"><div><h2>A little more<br><em>about your support.</em></h2></div><div class="questions"><details><summary>What can £35 a month support?<span>+</span></summary><p>For £35 a month, you can support a woman to attend fitness classes for a month. It helps remove a financial barrier so she can take part in movement and connect with the community.</p></details><details><summary>Can I make a single donation instead?<span>+</span></summary><p>Yes. Choose “Single donation” above to explore a one-off amount. Both single and monthly support will help BOAN widen access to its work when online giving opens.</p></details><details><summary>Can I donate online now?<span>+</span></summary><p>Not yet. This is a preview of the donation page. You can explore amounts and review your choice, but no payment details are collected, no money is taken and no monthly donation is set up.</p></details><details><summary>Can my organisation help?<span>+</span></summary><p>We welcome conversations about funding, sponsorship, venues, expertise and other practical support. Visit <a href="contact-us.html?topic=partnerships">Contact Us</a> to explore a partnership.</p></details></div></section>
<dialog id="donation-review" aria-labelledby="review-title"><button class="close" data-close-review aria-label="Close donation review">×</button><h2 id="review-title">A little giving.<br><em>More possibility.</em></h2><p id="review-amount" class="review-amount"></p><p id="review-impact"></p><p class="preview-note">This is a preview of your choice. No payment has been taken and no recurring donation has been set up.</p><div class="review-actions"><button class="button outline" data-close-review type="button">Change my choice</button><a class="button lime" id="giving-contact" href="contact-us.html?topic=support">Ask about giving ${arrow}</a></div></dialog>`;

const community = readFileSync(new URL('./pages/join-community.html', import.meta.url), 'utf8');
const privacyPolicy = readFileSync(new URL('./pages/privacy-policy.html', import.meta.url), 'utf8');
const healthQuestionnaire = readFileSync(new URL('./pages/health-questionnaire.html', import.meta.url), 'utf8');

const events = readFileSync(new URL('./pages/events.html', import.meta.url), 'utf8');

export const pages = [
  {file:'index.html', title:'Feel supported. Grow stronger. Thrive together.', description:'A women-only community for movement, wellbeing and meaningful connection. Explore BOAN, get involved or support another woman’s access to fitness.', content:home},
  {file:'about-us.html', title:'About Us', description:'Meet Builders Of A Nation, a female-only CIC working to widen access to wellbeing, movement and community.', content:about},
  {file:'our-programs.html', title:'Our Programmes', description:'Explore movement, workshops, creative activities and retreats with BOAN.', content:programs},
  {file:'events.html', title:'Events', description:'Discover BOAN events for women in Hackney. Find community gatherings, movement, wellbeing, learning and creative experiences.', content:events},
  {file:'join-community.html', title:'Join our community', description:'Find your way into the BOAN community. Explore wellbeing opportunities, financial support and how to take your first step in Hackney.', content:community},
  {file:'get-involved.html', title:'Get Involved', description:'Volunteer, partner with BOAN or become an ambassador to help women and communities thrive.', content:involved},
  {file:'contact-us.html', title:'Contact Us', description:'Start a conversation with BOAN about programmes, participation, volunteering, partnerships or supporting our work.', content:contact},
  {file:'support-our-work.html', title:'Support Our Work', description:'Explore single and monthly donations to BOAN. For £35 a month, support a woman to attend fitness classes for a month.', content:support},
  {file:'privacy-policy.html', title:'Privacy Policy', description:'How Builders Of A Nation CIC collects, uses, stores and shares personal information, and your privacy rights.', content:privacyPolicy},
  {file:'health-questionnaire.html', title:'Register your interest — health questionnaire', description:'Register your interest in BOAN and complete the PAR-Q+ health questionnaire with answer-based follow-up questions.', content:healthQuestionnaire, noindex:true},
];

const publicOrigin = 'https://www.boan.uk';
const shareImage = `${publicOrigin}/images/together-we-rise.png`;
const metaText = value => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

export function renderPage(page) {
  const nav = navigation.map(([url,text])=>`<a href="${url}"${page.file===url?' aria-current="page"':''}>${text}</a>`).join('');
  const canonicalUrl = new URL(page.file === 'index.html' ? '/' : `/${page.file}`, publicOrigin).href;
  const sharing = `<link rel="canonical" href="${canonicalUrl}"/>
<meta property="og:type" content="website"/>
<meta property="og:locale" content="en_GB"/>
<meta property="og:site_name" content="BOAN — Builders Of A Nation"/>
<meta property="og:title" content="${metaText(`BOAN — ${page.title}`)}"/>
<meta property="og:description" content="${metaText(page.description)}"/>
<meta property="og:url" content="${canonicalUrl}"/>
<meta property="og:image" content="${shareImage}"/>
<meta property="og:image:secure_url" content="${shareImage}"/>
<meta property="og:image:type" content="image/png"/>
<meta property="og:image:width" content="1254"/>
<meta property="og:image:height" content="1254"/>
<meta property="og:image:alt" content="Together, we rise."/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${metaText(`BOAN — ${page.title}`)}"/>
<meta name="twitter:description" content="${metaText(page.description)}"/>
<meta name="twitter:image" content="${shareImage}"/>
<meta name="twitter:image:alt" content="Together, we rise."/>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><meta name="theme-color" content="#ff66c4"/>${sharing}<meta name="description" content="${page.description}"/>${page.noindex ? '<meta name="robots" content="noindex,nofollow"/>' : ''}<title>BOAN — ${page.title}</title><link rel="icon" type="image/svg+xml" href="/favicon.svg"/><link rel="stylesheet" href="/src/style.css"/></head><body data-page="${page.file}">
<a class="skip-link" href="#main">Skip to content</a><header class="site-header"><a class="brand" href="index.html" aria-label="BOAN home">${brand}</a><nav id="main-nav" aria-label="Main navigation">${nav}</nav><div class="header-actions">${link('support-our-work.html','Support Our Work','button compact support-link').replace('<a ', page.file === 'support-our-work.html' ? '<a aria-current="page" ' : '<a ')}</div><button class="menu-toggle" aria-label="Open menu" aria-controls="main-nav" aria-expanded="false"><span></span><span></span><span></span></button></header>
<main id="main" tabindex="-1">${page.content}</main><footer><div class="footer-top"><a class="brand" href="index.html" aria-label="Back to BOAN home">${brand}</a><p>Stronger women.<br>Stronger communities.<br><em>A future we build together.</em></p><div class="footer-links">${navigation.map(([url,text])=>`<a href="${url}">${text}</a>`).join('')}<a href="support-our-work.html">Support Our Work ${arrow}</a></div></div><div class="footer-bottom"><span>© <span id="year"></span> Builders Of A Nation</span><a class="privacy-link" href="privacy-policy.html"${page.file === 'privacy-policy.html' ? ' aria-current="page"' : ''}>Privacy Policy</a><span>A women-only community interest company.</span></div></footer><script type="module" src="/src/main.js"></script></body></html>`;
}
