export interface WorkItem {
  slug: string;
  number: string;
  title: string;
  tagline: string;
  /** One-line pitch on the home page card and the case study card. Falls back to `tagline`. */
  summaryTagline?: string;
  company: string;
  /** Shown above the title instead of `company`, e.g. for a capstone brief. Story format only. */
  eyebrow?: string;
  role: string;
  platforms?: string;
  duration: string;
  tools: string;
  illustrationType: string;
  overview: string;
  overviewTitle?: string;
  previewText?: string;
  challenge: string;
  challengeTitle?: string;
  process: string[];
  processTitle?: string;
  processIntro?: string;
  approach: string;
  keyContributions: string[];
  additionalSections?: { title: string; body: string }[];
  outcomeTitle?: string;
  outcome: string;
  /** Story format: show the outcome after the screenshots instead of before them. */
  outcomeAfterGallery?: boolean;
  showAtAGlance?: boolean;
  /** `caption` is shown under the image. The first image also leads the rendered page, under the header. */
  atAGlanceImages?: { src: string; caption: string; alt: string; width: number; height: number; row?: number }[];
  learningsTitle?: string;
  learnings?: string;
  learningPoints?: string[];
  layoutVersion?: number;
  featured: boolean;
  archived: boolean;
  layoutFormat: "standard" | "narrative" | "process-heavy" | "before-after" | "minimal" | "preview" | "story";
}

// --- FEATURED WORK (shown on homepage + work page) ---

const fitpass: WorkItem = {
  slug: "fitpass-partner-app",
  number: "01",
  title: "From a list of features to a gym’s day",
  tagline: "Fitpass Partner App redesign",
  summaryTagline: "From a list of features to a gym’s day",
  company: "Fitpass",
  role: "Product Designer",
  platforms: "Mobile and desktop",
  duration: "6 months",
  tools: "Figma, FigJam",
  illustrationType: "fitpass",
  overviewTitle: "In short",
  overview:
    "Gym owners and managers use the Fitpass Partner App to run their day: bookings, sessions, schedules and who’s working out right now. Features had been added one at a time, and the app ended up organised the way it was built rather than the way a gym runs. I restructured it around the partner’s day. The work included a Today view, a live view of who’s in the gym, clearer modules, separate experiences for owners and managers, and new design system components to support all of it.",
  challenge: "",
  process: [],
  approach: "",
  keyContributions: [],
  additionalSections: [
    {
      title: "The problem",
      body:
        "A gym’s day has a rhythm: the morning rush, classes back to back, members walking in and out. A manager’s questions are simple. Who’s booked for the next class? Who’s here right now? Is anything off? In the old app, answering even one of these often meant visiting several sections, because each feature was its own destination.",
    },
    {
      title: "What the audit showed",
      body:
        "I audited every screen and mapped the daily workflows against them, and the same problems kept coming up. Navigation was organised by feature, so you had to know where something lived before you could get it done. Nothing told you how the day was going without digging around.\n\nOwners and managers were also getting the exact same app, even though they need different things. Owners look at the bigger picture, like schedules, business details and the week ahead. Managers mostly care about the next few hours.",
    },
    {
      title: "Key decisions",
      body:
        "Before touching any screens, I sorted the app into modules like bookings, sessions, schedules and gym information, so new features would have a clear home instead of piling up in the navigation. The home screen became a Today view that a manager can read in a few seconds between other tasks, and a live view shows who’s working out without anyone having to walk the floor to check.\n\nOwners and managers each got an experience built around what they need, sitting on the same modules underneath, so nothing had to be designed twice. Where partner workflows needed components the design system didn’t have yet, I added them to the system rather than making one-offs, so they work on mobile and desktop alike.",
    },
  ],
  outcomeTitle: "Where it landed",
  outcome:
    "A manager opening the app now sees today first, not a menu. Features are grouped by the job they help with. And for a product that keeps growing, new features now have a clear place to go.",
  learningsTitle: "Looking back",
  learnings:
    "Operational products don’t always need more features. They need a better way to bring the right information together. The biggest change in this project wasn’t a new feature but deciding where everything lives.",
  showAtAGlance: true,
  atAGlanceImages: [
    {
      src: "/work/fitpass-partner-app/clearer-view-of-the-day.webp",
      caption: "A clearer view of the day",
      alt: "A clearer view of the day: the Partner App Today screen with workouts booked, earnings, people currently working out and today's schedule",
      width: 1600,
      height: 823,
    },
    {
      src: "/work/fitpass-partner-app/find-sessions-quickly.webp",
      caption: "Find the right session quickly",
      alt: "Find the right session quickly: today's schedule filtered by workout type to show only Yoga sessions",
      width: 1600,
      height: 823,
    },
    {
      src: "/work/fitpass-partner-app/routine-tasks.webp",
      caption: "Make routine tasks easier",
      alt: "Make routine tasks easier: the flow for adding a workout type with its days and timings to the gym schedule",
      width: 1600,
      height: 823,
    },
    {
      src: "/work/fitpass-partner-app/gym-information.webp",
      caption: "Keep gym information up to date",
      alt: "Keep gym information up to date: the gym profile with photos, amenities and a photo update request",
      width: 1600,
      height: 823,
    },
  ],
  layoutVersion: 9,
  featured: true,
  archived: false,
  layoutFormat: "story",
};

const abhiloans: WorkItem = {
  slug: "abhiloans-onboarding",
  number: "02",
  title: "Streamlining the path from sign-up to first loan for 500K+ users",
  tagline: "Abhiloans onboarding redesign",
  summaryTagline: "Designing around steps that couldn’t change, in a loan onboarding flow",
  company: "Abhiloans",
  role: "Product Designer",
  duration: "3 months",
  tools: "Figma",
  illustrationType: "abhiloans",
  overviewTitle: "In short",
  overview:
    "Abhiloans lets people borrow against their mutual funds, shares and bonds. Its main promise is speed: money in your account within hours, with no effect on your credit score. The onboarding didn’t feel fast. It was long, progress was unclear, some details had to be entered twice, and many people gave up at KYC or while pledging their securities.\n\nThose two steps are regulated and partly run by third parties, so they couldn’t be redesigned. The redesign focused on what surrounds them: clearer stages, fewer repeated fields, a loan summary shown earlier, loan types explained in plain language, and short screens that prepare people before each hand-off.",
  challenge: "",
  process: [],
  approach: "",
  keyContributions: [],
  additionalSections: [
    {
      title: "The problem",
      body:
        "A loan against your investments means proving who you are, linking your portfolio, choosing a loan type and pledging securities as collateral. Each step makes sense on its own, but together the old flow felt like one form after another with no end in sight.\n\nGoing through it, the problems were easy to spot. There were no visible stages, so people never knew how much was left. Some details were asked for twice, which in a financial app makes you wonder whether the first attempt went through. The hardest steps also came without warning. One tap on Continue and you were on a KYC or pledge screen that looked nothing like the rest of the app, and that’s where most people dropped off.",
    },
    {
      title: "What couldn’t change",
      body:
        "KYC and pledging are required, regulated, and largely fixed in order, and their screens belonged to third parties. That changed the question from “how can these steps be simpler?” to “how can people get through them with enough context to finish?”",
    },
    {
      title: "Key decisions",
      body:
        "The biggest change was showing people their loan early. In the old flow, most of the effort came before anyone saw what they’d get. Now people see how much they can borrow on their mutual funds and stocks, and on what terms, before they reach KYC. A tedious step is much easier to finish when you know what’s waiting at the end.\n\nThe third-party screens couldn’t be changed, so the screens just before them do the preparing: what’s about to happen, why it’s needed and what to keep handy. Loan types got the same plain treatment. Instead of defining “overdraft” and “term loan”, the comparison shows how you take the money out, how interest is charged and how you repay it. The whole flow now sits in six named stages with a progress indicator running through it, and the fields asking for things the app already knew are gone.",
    },
  ],
  outcomeTitle: "Where it landed",
  outcome:
    "Every step that makes the loan secure is still there. What changed is how the flow feels: people know where they are, what comes next and what they’re applying for. They also know what an outside screen will ask of them before they reach it.",
  learningsTitle: "Looking back",
  learnings:
    "Some of the complexity in financial products can’t be designed away. The opportunity is to organise it so users don’t have to carry it themselves.\n\nOne thing worth doing differently next time: setting up stage-by-stage drop-off tracking before launch. Drop-off was the original problem, so a clean before-and-after would have been the most useful thing to have.",
  showAtAGlance: true,
  atAGlanceImages: [
    {
      src: "/work/abhiloans-onboarding/clear-start.webp",
      caption: "A clear and compelling start",
      alt: "Clear and compelling start: the mobile welcome screen offering an instant loan in 4 hours against mutual funds, shares and bonds",
      width: 1600,
      height: 825,
    },
    {
      src: "/work/abhiloans-onboarding/quick-input.webp",
      caption: "Quick input, instant insight",
      alt: "Quick input, instant insight: choosing mutual funds or shares and bonds, then entering a mobile and PAN number to check the loan amount",
      width: 1600,
      height: 825,
    },
    {
      src: "/work/abhiloans-onboarding/loan-type-choice.webp",
      caption: "Clear choices between loan types",
      alt: "Clear choices with real clarity: the desktop step comparing an overdraft with a term loan, with progress steps on the left",
      width: 1600,
      height: 825,
    },
    {
      src: "/work/abhiloans-onboarding/emi-plans.webp",
      caption: "Transparent repayment options",
      alt: "Transparent repayment options: EMI plans with total interest, processing fee and the amount received",
      width: 1600,
      height: 825,
    },
  ],
  layoutVersion: 12,
  featured: true,
  archived: false,
  layoutFormat: "story",
};

const ema: WorkItem = {
  slug: "ema-persona-chatbot",
  number: "03",
  title: "Ema Personas & Chatbot Builder",
  tagline: "Designing a system for configuring, managing and using reusable AI-powered workflows across an organisation",
  summaryTagline: "How a company sets up its AI, and how its people talk to it",
  company: "Ema",
  role: "Product Designer",
  duration: "6 months",
  tools: "Figma, FigJam",
  illustrationType: "ema",
  overviewTitle: "In short",
  overview:
    "Ema is an enterprise AI platform that provides “AI Employees” to automate business workflows. Personas is the part of the product that covers two things: how admins set up reusable AI workflows, and how employees then use those workflows through a conversation. There are two kinds of user in one system: the people who configure it and the people who talk to it.",
  challenge: "",
  process: [],
  approach: "",
  keyContributions: [],
  additionalSections: [
    {
      title: "The design problem",
      body:
        "For admins, setting up an AI workflow involves a lot of complexity: what it connects to, what it’s allowed to do and how it should behave. Most admins aren’t engineers. End users shouldn’t need to know any of that. They want to ask for something and get it done. The question running through both sides was how much of the system each person should see.",
    },
    {
      title: "Areas of work",
      body:
        "My work covered how Personas are created, from the setup flow to the decisions an admin makes along the way, and how they’re managed once an organisation has many of them. It also covered how end users meet them, in the conversational interface where those workflows become something you talk to.",
    },
    {
      title: "A note on what’s shown",
      body:
        "This project is under confidentiality, so the details and screens here are limited. I’m happy to walk through it on a call.",
    },
  ],
  outcome: "",
  layoutVersion: 7,
  featured: true,
  archived: false,
  layoutFormat: "story",
};

// --- MAIN WORK (shown on work page, not homepage) ---

const epic: WorkItem = {
  slug: "epic-reading-onboarding",
  number: "01",
  title: "Helping kids find a book when they don’t know what they want",
  tagline: "Epic Explore page redesign",
  summaryTagline: "Helping kids find a book when they don’t know what they want",
  company: "Epic",
  role: "Product Designer",
  duration: "2 months",
  tools: "Figma, FigJam",
  illustrationType: "epic",
  overviewTitle: "In short",
  overview:
    "Epic is a digital library for kids, and Explore is where they go to find something new. The old page was mostly rows of books plus search. That works if you know what you’re looking for, and most kids don’t. I redesigned Explore around the different ways kids actually decide what to read: a favourite character, the next book in a series, what’s popular, a theme or season, or just something that looks interesting.",
  challenge: "",
  process: [],
  approach: "",
  keyContributions: [],
  additionalSections: [
    {
      title: "Context",
      body:
        "At Epic I worked across retention, content pages and discovery. Explore brought together the parts of product design I enjoy most: how people discover things, visual systems for large libraries, and making one experience work across screen sizes.",
    },
    {
      title: "Starting from the kids’ questions",
      body:
        "I began by listing what a child might be thinking when they open Explore. “Show me books about my favourite character.” “Where’s the next book in the series I’m reading?” “What’s popular?” Or simply, “I don’t know what to read. Show me something interesting.”\n\nSearch only helps with the first of these, and only if the child can type what they want. Many of Epic’s readers are still learning to read, so the page needed ways in that don’t depend on words.",
    },
    {
      title: "Key decisions",
      body:
        "Different questions needed different shelves, so the identical rows gave way to a mix of rails for characters, series, topics, top charts, new releases and themed collections. Each one has its own look, so the page no longer feels like the same row repeated all the way down.\n\nCharacters became a way in, because kids recognise a face long before they can read a title. Browse by Characters and a page for each character let them start from someone they already like. Series got a spot of their own too, since finishing a book is the easiest moment to suggest the next one. Themed collections like Halloween or dinosaurs give kids who are just browsing somewhere to begin.",
    },
    {
      title: "Don’t stretch the tablet layout",
      body:
        "On large screens, the old layout fit too many books into a single row and the page felt crowded. A 12-column grid adjusts the number and size of cards to the screen, so browsing feels the same on tablet and web. The shared grid also kept the variety manageable, since more kinds of rail means more to build and maintain.",
    },
  ],
  outcomeTitle: "Where it landed",
  outcome:
    "Explore went from one main way in to several, based on characters, series, topics, popularity and the time of year. It also gave tablet and web a common layout foundation that adapts to each screen.",
  learningsTitle: "Looking back",
  learnings:
    "For a product full of content, discovery depends less on how much you have and more on how many ways people have into it.\n\nNext time, I’d want to know which entry points kids actually use. My guess is that characters and series do most of the work, and that would decide what sits at the top of the page.",
  showAtAGlance: true,
  atAGlanceImages: [
    {
      src: "/work/epic-explore/redesigned-explore.webp",
      caption: "The redesigned Explore page, next to the old design",
      alt: "Redesigned Explore page: the old design next to the new design with a large featured book and category tabs",
      width: 1600,
      height: 901,
    },
    {
      src: "/work/epic-explore/browse-by-characters.webp",
      caption: "Browse by characters",
      alt: "Browse by Characters carousel with familiar characters and top charts on Epic",
      width: 1600,
      height: 901,
    },
    {
      src: "/work/epic-explore/character-page-dedicated.webp",
      caption: "A dedicated page for each character",
      alt: "Dedicated page for characters: the Scaredy Monster page with its books, videos and motion comics",
      width: 1600,
      height: 900,
    },
    {
      src: "/work/epic-explore/next-in-series.webp",
      caption: "Next in series recommendation",
      alt: "Next in series recommendation: the hero section suggesting the next Scaredy Monster book",
      width: 1600,
      height: 901,
    },
    {
      src: "/work/epic-explore/top-charts.webp",
      caption: "A distinct treatment for top charts",
      alt: "Distinct visual treatment for top charts: a ranked Top 10 row with large numbers, above topics for you",
      width: 1600,
      height: 901,
    },
    {
      src: "/work/epic-explore/themes-and-occasions.webp",
      caption: "Discover books by theme or occasion",
      alt: "Discover books by theme or occasion: Halloween and Dino World collections with themed artwork",
      width: 1600,
      height: 901,
    },
    {
      src: "/work/epic-explore/new-releases.webp",
      caption: "A sneak peek into new releases",
      alt: "Sneak peek into new releases: a Bark Park series preview and an audiobooks row",
      width: 1600,
      height: 901,
    },
  ],
  layoutVersion: 12,
  featured: false,
  archived: false,
  layoutFormat: "story",
};

const portfolio: WorkItem = {
  slug: "preritayadav-portfolio",
  number: "05",
  title: "Portfolio Website",
  tagline:
    "A hand-drawn, canvas-based portfolio that is itself a design artifact",
  company: "Personal",
  role: "Designer",
  duration: "Ongoing",
  tools: "Figma",
  illustrationType: "portfolio",
  overview:
    "Designed preritayadav.com, a portfolio that rejects template conventions in favor of an interactive canvas experience. The site uses hand-drawn shapes, wobbly borders, and a sketch-like visual language to turn the portfolio itself into a piece of design work.",
  challenge:
    "Designer portfolios tend to look the same: clean grids, sans-serif type, predictable layouts. The challenge was creating something that felt genuinely personal and memorable while remaining functional, accessible, and professional. The site needed to be a portfolio and a demonstration of design thinking simultaneously.",
  process: [
    "Concept Exploration",
    "Visual Language Definition",
    "Component Design",
    "Interaction Design",
    "Prototyping",
    "Iteration",
  ],
  approach:
    "I explored the idea of a hand-drawn canvas as the primary interaction model, treating the portfolio like a living sketchbook rather than a collection of pages. I designed custom canvas components (project cards, annotations, buttons), shaped the wobbly visual language, and designed a browse-only interaction mode that lets visitors navigate without editing tools.",
  keyContributions: [
    "Conceived the hand-drawn canvas concept as a portfolio medium",
    "Designed custom canvas components for project cards, annotations, buttons, and image frames",
    "Created the wobbly, sketch-like visual language, where every shape is drawn a little differently",
    "Designed a canvas layout for every page, built around a single readable column",
    "Designed a browse-only interaction mode with custom cursors and hover states",
    "Paired the visual canvas with accessible navigation for screen readers",
  ],
  outcome:
    "A one-of-a-kind portfolio experience that doubles as a demonstration of design craft. The hand-drawn aesthetic creates a memorable first impression, the canvas-based navigation invites exploration, and the content stays readable and accessible to everyone.",
  featured: false,
  archived: false,
  layoutVersion: 5,
  layoutFormat: "minimal",
};

// --- ARCHIVED WORK (shown in archive section on work page) ---

const superTeacher: WorkItem = {
  slug: "super-teacher-fees",
  number: "01",
  title: "Fee management for teachers who run their own coaching classes",
  tagline: "Super Teacher fee management system",
  summaryTagline: "Fee management for independent coaching teachers (10kdesigners capstone)",
  company: "Super Teacher",
  eyebrow: "10kdesigners capstone · Brief from Toppr (Super Teacher)",
  role: "Product Designer",
  duration: "1 month",
  tools: "Figma, FigJam",
  illustrationType: "superteacher",
  overviewTitle: "In short",
  overview:
    "For our 10kdesigners capstone, Toppr gave us a brief for Super Teacher, a platform for independent teachers who run coaching centres. The brief asked for a way for teachers to set up fees, track payments, mark students as paid and send reminders, without making their day more complicated.",
  challenge: "",
  process: [],
  approach: "",
  keyContributions: [],
  additionalSections: [
    {
      title: "Talking to teachers",
      body:
        "Before designing anything, I spoke to the people who actually manage fees every day. I interviewed a few teachers running coaching centres and tuition classes, and alongside that we looked at how existing fee tools handle the same jobs.\n\nA few things stood out. Fees aren’t one structure, since different batches pay differently, and teachers think about the whole batch and each student in it at the same time. Chasing unpaid fees is a regular part of the job. Refunds, waivers and blocking access for students who haven’t paid don’t happen often, but when they do, they need to be quick.",
    },
    {
      title: "Mapping the Workflows",
      body:
        "We broke the experience into smaller tasks and mapped how they connected.\nThe flow covered:\nCreating a batch → Setting up fees → Tracking payments → Marking students paid → Sending reminders\nWe also considered less frequent edge cases such as refunds, fee waivers, and restricting students when fees remain unpaid. The flow went through multiple iterations as we explored the different ways these actions could fit together.",
    },
    {
      title: "What we designed",
      body:
        "The dashboard shows how fee collection is going at a glance, and fee setup works for new and existing batches, whatever structure a teacher uses. Every student has a clear payment status, and the everyday jobs, like marking someone as paid or sending a reminder, are one click away.\n\nThe rarer cases, refunds and access restrictions, have their own controls. Bulk actions mean a teacher doesn’t have to repeat the same step for every student in a batch.",
    },
    {
      title: "Reviews",
      body:
        "The Toppr design team reviewed our early wireframes and questioned some of our assumptions, which changed the flows before we got to visual design.",
    },
    {
      title: "Testing",
      body:
        "We then tested the prototype with one of the teachers we’d interviewed, using five real tasks: create a batch and set its fees, add bank details, send a reminder, restrict a student’s access and issue a refund. One session isn’t proof that the design works, but it showed us where the experience needed more clarity and led to another round of iterations.",
    },
  ],
  outcome:
    "The final concept brought the key fee management workflows into one structured experience, from setting up fees to tracking payments and following up with students.\n\nMore importantly, the project helped us move beyond designing individual screens and think about how a system should support frequent actions, edge cases, and different levels of information within the same workflow.",
  learningsTitle: "Looking back",
  learnings:
    "Our first flow wasn’t our last. The biggest change was realising that teachers keep switching between the batch and the individual student, and most of our iterations were about letting them do that without getting lost.",
  showAtAGlance: true,
  atAGlanceImages: [
    {
      src: "/work/super-teacher-fees/batch-overview.webp",
      caption: "Fees for a batch at a glance",
      alt: "Super Teacher by Toppr x 10kdesigners: the fees tab of a batch with students paid, amount earned and all payments",
      width: 1600,
      height: 825,
    },
    {
      src: "/work/super-teacher-fees/fee-management-overview.webp",
      caption: "Fee management overview",
      alt: "Fee management overview: earnings this month, batchwise earnings, all payments and fee structures across batches",
      width: 1600,
      height: 825,
    },
    {
      src: "/work/super-teacher-fees/batch-payments.webp",
      caption: "Batch details and payments",
      alt: "Batch details and payments: a student's payment history with send reminder, mark as paid and restrict access actions",
      width: 1600,
      height: 825,
    },
    {
      src: "/work/super-teacher-fees/fee-structures.webp",
      caption: "Fee structure management",
      alt: "Fee structure management: fee structures for each batch, all payments and a list of defaulters with quick actions",
      width: 1600,
      height: 825,
    },
  ],
  layoutVersion: 9,
  featured: false,
  archived: true,
  layoutFormat: "story",
};

const zkagi: WorkItem = {
  slug: "zkagi-landing",
  number: "01",
  title: "Making a technical AI product look credible and easy to read",
  tagline: "ZkAGI landing page",
  summaryTagline: "Making a technical AI product look credible and easy to read",
  company: "ZkAGI",
  role: "Product Designer",
  duration: "3 weeks",
  tools: "Figma",
  illustrationType: "zkagi",
  overviewTitle: "In short",
  overview:
    "ZkAGI was an early-stage startup working where AI, privacy and decentralised technology meet. This three-week project took the landing page from wireframe to final design. The page has since been replaced as the product and brand changed.",
  challenge: "",
  process: [],
  approach: "",
  keyContributions: [],
  additionalSections: [
    {
      title: "The problem",
      body:
        "The wireframe already set out what goes where: the big idea first, then the products (ZkSurfer, the Social Quest Engine, the AI Model Launchpad and the Privacy Ad Engine), then the roadmap. The open question was visual. How do you make concepts this technical look credible to people who know the space, without losing everyone else in the first scroll?",
    },
    {
      title: "The visual direction",
      body:
        "The look leans into the product’s technical side without turning into a wall of jargon or decoration. Each product section was built to make sense on its own and to be skimmed in a few seconds.\n\nThe roadmap became a timeline you can read at a glance, and it went through several rounds of iteration. The layouts are responsive too, so the page holds up on smaller screens.",
    },
  ],
  outcome:
    "The project resulted in a complete landing page concept that gave ZkAGI a clearer way to introduce its product and communicate its technical positioning.\nWhile the page is no longer live, the project remains a useful snapshot of an early exploration in designing for a technical AI product.",
  outcomeAfterGallery: true,
  learningsTitle: "Looking back",
  learnings:
    "The challenge was making a complex product understandable without making it seem simplistic. With the structure already in place, the visuals had to carry the credibility: if a technical product looks uncertain, people assume the technology is uncertain too.",
  showAtAGlance: true,
  atAGlanceImages: [
    {
      src: "/work/zkagi-landing/hero-section.webp",
      caption: "Hero section",
      alt: "Hero section: the ZkAGI landing page introducing a privacy-conscious decentralised AGI built for enterprises",
      width: 1600,
      height: 950,
    },
    {
      src: "/work/zkagi-landing/products.webp",
      caption: "Our products",
      alt: "Our products: cards for ZkSurfer, the Social Quest Engine, the AI Model Launchpad and the Privacy Ad Engine",
      width: 1600,
      height: 950,
    },
    {
      src: "/work/zkagi-landing/roadmap.webp",
      caption: "Roadmap",
      alt: "Roadmap: a timeline of quarterly milestones marked completed, in progress or planned",
      width: 1600,
      height: 950,
    },
  ],
  layoutVersion: 9,
  featured: false,
  archived: true,
  layoutFormat: "story",
};

const mentorDashboard: WorkItem = {
  slug: "toppr-mentor-dashboard",
  number: "08",
  title: "Showing mentors which students need them",
  tagline: "Toppr Mentor Dashboard",
  summaryTagline: "Showing mentors which students need them",
  company: "Toppr",
  role: "UX Designer",
  duration: "1 month",
  tools: "Figma",
  illustrationType: "toppr",
  overviewTitle: "In short",
  overview:
    "This was my first project at Toppr. Mentors there support students who each follow their own learning path, set by the platform. They had plenty of data but no easy way to see who was falling behind, who was doing well, or what to tell parents. I worked with the product and data teams to design a dashboard that answers those questions directly.",
  challenge: "",
  process: [],
  approach: "",
  keyContributions: [],
  additionalSections: [
    {
      title: "The problem",
      body:
        "A mentor might look after dozens of students, each on a different path. Raw numbers tell a mentor what happened. They don’t tell them what to do next.",
    },
    {
      title: "What I worked on",
      body:
        "I worked with the data team to figure out which signals actually matter to a mentor, and to put them in plain terms. Those became status indicators at the top of the dashboard, so the students who need attention stand out straight away.\n\nFrom there, a mentor can open any student to see their sessions, topics and milestones. Messaging parents happens on the same screen, so mentors can act on what they see without switching tools.",
    },
  ],
  outcome: "",
  showAtAGlance: true,
  atAGlanceImages: [
    {
      src: "/work/toppr-mentor-dashboard/student-snapshot.webp",
      caption: "A quick snapshot of student progress",
      alt: "A quick snapshot of student progress: overall attendance, attendance trends and subject-wise attendance",
      width: 1600,
      height: 825,
    },
    {
      src: "/work/toppr-mentor-dashboard/session-insights.webp",
      caption: "Detailed session insights",
      alt: "Detailed session insights: each class with its date, the topic taught and whether the student attended",
      width: 1600,
      height: 825,
    },
    {
      src: "/work/toppr-mentor-dashboard/student-search.webp",
      caption: "Find any student quickly",
      alt: "Find any student quickly: searching students by name or admission number, including an empty result state",
      width: 1600,
      height: 825,
    },
    {
      src: "/work/toppr-mentor-dashboard/topics-analysis.webp",
      caption: "Identify strong and weak topics",
      alt: "Identify strong and weak topics: strong and focus areas per subject with homework scores",
      width: 1600,
      height: 825,
    },
  ],
  layoutVersion: 8,
  featured: false,
  archived: true,
  layoutFormat: "story",
};

const birdTab: WorkItem = {
  slug: "bird-tab",
  number: "09",
  title: "BirdTab",
  tagline:
    "A Chrome extension that turns every new tab into a bird discovery moment",
  company: "Personal Play",
  role: "Designer",
  duration: "Ongoing",
  tools: "Figma",
  illustrationType: "birdtab",
  overview:
    "BirdTab is a personal project: a Chrome extension for bird enthusiasts where every new tab reveals a beautiful bird from your region. It's a small, joyful piece of software that turns the mundane act of opening a browser tab into a moment of discovery and connection with the natural world.",
  challenge:
    "New tab extensions are a crowded space, but most focus on productivity or generic nature photography. The challenge was designing something specifically for bird lovers, with regional relevance, species information, and a visual experience that makes you pause and appreciate rather than immediately navigate away.",
  process: [
    "Concept",
    "Bird Data Research",
    "Visual Design",
    "Information Architecture",
    "Prototyping",
    "Beta Testing",
  ],
  approach:
    "I designed the experience around the moment of delight: the split second when a new tab opens and you see a bird you recognize (or one you've never seen before). The design is deliberately minimal: a full-bleed photograph, the bird's name, and a subtle region indicator. Everything else stays out of the way. The birds shown are species actually observed near the user.",
  keyContributions: [
    "Conceived and designed the product from idea to implementation",
    "Created a minimal, photography-first interface that prioritizes the bird",
    "Used regional bird sightings to show species relevant to the user's location",
    "Designed species information cards that educate without overwhelming",
    "Refined the new tab experience through beta testing",
  ],
  outcome:
    "A small, personal project that brings a moment of calm and curiosity to every new browser tab, turning a utility action into a chance to learn about the birds that share your environment.",
  featured: false,
  archived: true,
  layoutVersion: 5,
  layoutFormat: "minimal",
};

export const workItems: WorkItem[] = [
  fitpass,
  abhiloans,
  ema,
  epic,
  portfolio,
  superTeacher,
  zkagi,
  mentorDashboard,
  birdTab,
];

export function getFeaturedWork(): WorkItem[] {
  return workItems.filter((item) => item.featured);
}

export function getMainWork(): WorkItem[] {
  return workItems.filter((item) => !item.archived);
}

export function getArchivedWork(): WorkItem[] {
  return workItems.filter((item) => item.archived);
}

export function getWorkBySlug(slug: string): WorkItem | undefined {
  return workItems.find((item) => item.slug === slug);
}

/** One-line pitch for the home page card and the case study card, with the WorkItem field it comes from. */
export function workPitch(item: WorkItem): { field: "summaryTagline" | "tagline"; text: string } {
  return item.summaryTagline ? { field: "summaryTagline", text: item.summaryTagline } : { field: "tagline", text: item.tagline };
}

/** Title shown on the WIP work listing card ("Company: Title"). One field on the canvas, so one key: `workListing.cards.<slug>`. */
export function listingCardTitle(item: WorkItem): string {
  return `${item.company}: ${item.title}`;
}
