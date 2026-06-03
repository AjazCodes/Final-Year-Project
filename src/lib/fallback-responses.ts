/**
 * fallback-responses.ts
 *
 * Pre-built content returned when the Gemini API is unavailable or quota-limited.
 * Ensures the application NEVER crashes or shows a blank response during a demo.
 *
 * Every fallback is marked with a console note so developers can see it was used.
 */

// ─── Resume Fallbacks ─────────────────────────────────────────────────────────

export const FALLBACK_SUMMARY =
    "Results-driven professional with demonstrated expertise in delivering high-quality solutions " +
    "within fast-paced, collaborative environments. Proven ability to manage complex projects end-to-end, " +
    "communicate effectively across teams, and consistently exceed performance expectations. " +
    "Committed to continuous learning and applying emerging technologies to solve real-world challenges.";

export const FALLBACK_EXPERIENCE =
    "• Spearheaded the end-to-end development of a core product feature, reducing processing time by 35% " +
    "and improving overall system reliability.\n" +
    "• Orchestrated cross-functional collaboration between engineering, design, and business teams, " +
    "delivering three major milestones ahead of schedule.\n" +
    "• Optimised data pipelines and automated repetitive workflows, saving the team an estimated " +
    "10+ hours of manual effort per week.";

export const FALLBACK_SKILLS =
    "JavaScript, TypeScript, React, Node.js, Python, SQL, Git, REST APIs, " +
    "Agile Methodology, Problem Solving, Team Leadership, Communication";

// ─── Cover Letter Fallback ────────────────────────────────────────────────────

export const FALLBACK_COVER_LETTER =
    "Dear Hiring Manager,\n\n" +
    "I am writing to express my strong interest in this position. With my background in delivering " +
    "impactful results and my passion for continuous growth, I am confident that I would be a valuable " +
    "addition to your team.\n\n" +
    "Throughout my career, I have developed a strong foundation in both technical and collaborative skills. " +
    "I thrive in environments that challenge me to think critically and work cross-functionally to deliver " +
    "meaningful outcomes. My experience has equipped me with the tools to adapt quickly, communicate clearly, " +
    "and contribute from day one.\n\n" +
    "I am particularly drawn to your organisation because of its commitment to innovation and excellence. " +
    "I believe my skills and dedication align well with your team's goals, and I look forward to the " +
    "opportunity to contribute to your continued success.\n\n" +
    "Thank you for considering my application. I would welcome the chance to discuss how I can add value " +
    "to your team.\n\n" +
    "Sincerely,\n[Your Name]";

// ─── Interview Questions Fallback ─────────────────────────────────────────────

export const FALLBACK_INTERVIEW_QUESTIONS = [
    { id: 1,  text: "What does OOP stand for?",
      options: ["Object-Oriented Programming","Open-Origin Protocol","Objective Output Processing","Operator Oriented Program"],
      correctAnswer: "Object-Oriented Programming" },
    { id: 2,  text: "Which data structure uses LIFO order?",
      options: ["Queue","Stack","Linked List","Tree"],
      correctAnswer: "Stack" },
    { id: 3,  text: "What is the time complexity of binary search?",
      options: ["O(n)","O(n²)","O(log n)","O(1)"],
      correctAnswer: "O(log n)" },
    { id: 4,  text: "Which HTTP method is used to update an existing resource?",
      options: ["GET","POST","PUT","DELETE"],
      correctAnswer: "PUT" },
    { id: 5,  text: "What does CSS stand for?",
      options: ["Cascading Style Sheets","Computer Style Syntax","Creative Styling System","Common Syntax Styles"],
      correctAnswer: "Cascading Style Sheets" },
    { id: 6,  text: "Which keyword declares a constant in JavaScript?",
      options: ["var","let","const","static"],
      correctAnswer: "const" },
    { id: 7,  text: "What does SQL stand for?",
      options: ["Structured Query Language","Simple Question Language","System Query Logic","Structured Question Logic"],
      correctAnswer: "Structured Query Language" },
    { id: 8,  text: "What is a REST API?",
      options: ["A database system","A UI framework","An architectural style for networked applications","A testing tool"],
      correctAnswer: "An architectural style for networked applications" },
    { id: 9,  text: "Which Git command stages all changes?",
      options: ["git commit","git push","git add .","git pull"],
      correctAnswer: "git add ." },
    { id: 10, text: "What does JSON stand for?",
      options: ["JavaScript Object Notation","Java Syntax Object Naming","JavaScript Ordered Numbers","Java Script Online Networking"],
      correctAnswer: "JavaScript Object Notation" },
    { id: 11, text: "Which principle states a class should have only one reason to change?",
      options: ["Open/Closed Principle","Liskov Substitution","Single Responsibility Principle","Dependency Inversion"],
      correctAnswer: "Single Responsibility Principle" },
    { id: 12, text: "What is the purpose of a foreign key in a database?",
      options: ["To encrypt data","To link two tables","To create indexes","To store images"],
      correctAnswer: "To link two tables" },
    { id: 13, text: "Which of the following is NOT a JavaScript data type?",
      options: ["String","Boolean","Integer","Symbol"],
      correctAnswer: "Integer" },
    { id: 14, text: "What does 'npm' stand for?",
      options: ["Node Package Manager","New Program Module","Network Protocol Manager","Node Process Monitor"],
      correctAnswer: "Node Package Manager" },
    { id: 15, text: "What is the difference between == and === in JavaScript?",
      options: ["No difference","=== checks value and type, == checks only value","== checks value and type, === checks only value","=== is for strings only"],
      correctAnswer: "=== checks value and type, == checks only value" },
    { id: 16, text: "What does 'async/await' do in JavaScript?",
      options: ["Handles CSS animations","Manages synchronous code","Simplifies working with Promises","Creates database connections"],
      correctAnswer: "Simplifies working with Promises" },
    { id: 17, text: "Which algorithm is commonly used for sorting large datasets efficiently?",
      options: ["Bubble Sort","Merge Sort","Linear Search","Insertion Sort"],
      correctAnswer: "Merge Sort" },
    { id: 18, text: "What is the role of a version control system?",
      options: ["To manage CSS versions","To track changes in code over time","To run automated tests","To deploy applications"],
      correctAnswer: "To track changes in code over time" },
    { id: 19, text: "What is a primary key in a database?",
      options: ["A key used for encryption","A unique identifier for each record","A foreign reference to another table","A type of database index"],
      correctAnswer: "A unique identifier for each record" },
    { id: 20, text: "Which of the following best describes Agile methodology?",
      options: ["A waterfall-based process","A rigid planning model","An iterative and incremental approach to development","A database design pattern"],
      correctAnswer: "An iterative and incremental approach to development" },
];

// ─── ATS / Tailoring Fallback ─────────────────────────────────────────────────

export const FALLBACK_TAILORING = {
    match: 72,
    skills: ["Project Management", "Data Analysis", "Cloud Computing", "Agile Scrum", "Leadership"],
    keywords: ["results-driven", "cross-functional", "scalable", "stakeholder", "KPIs", "optimization", "agile", "delivery"],
    tips: "To improve your ATS score, incorporate industry-specific keywords from the job description naturally " +
          "throughout your experience bullets and summary. Quantify your achievements with metrics wherever possible, " +
          "and ensure your resume uses standard section headings like 'Work Experience' and 'Education'.",
    updatedResume: {
        personalInfo: {
            name: "Your Name",
            title: "Professional Title",
            email: "your.email@example.com",
            phone: "+1234567890",
            summary: "Results-driven professional with demonstrated expertise in delivering high-quality solutions " +
                     "within fast-paced, collaborative environments. Proven ability to manage complex projects end-to-end, " +
                     "communicate effectively across cross-functional teams, and consistently exceed KPIs. " +
                     "Committed to continuous learning and applying emerging technologies to drive optimization and scalable delivery."
        },
        education: [{ school: "University", degree: "Degree", year: "Year" }],
        experience: [{
            company: "Company",
            role: "Role",
            duration: "Duration",
            description: "• Spearheaded the end-to-end development of a core product feature, reducing processing time by 35%.\n" +
                         "• Orchestrated cross-functional collaboration between engineering, design, and stakeholder teams.\n" +
                         "• Optimized data pipelines and automated workflows, improving delivery KPIs by 20%."
        }],
        skills: ["Project Management", "Data Analysis", "Cloud Computing", "Agile Scrum", "Leadership",
                 "JavaScript", "TypeScript", "React", "Node.js", "Communication"],
        certifications: [{ name: "", url: "" }],
        hobbies: []
    },
};

// ─── ATS Analyzer Fallback ────────────────────────────────────────────────────

export const FALLBACK_ATS_ANALYSIS = `
ATS SCORE: 68/100

KEYWORD MATCH: Your resume covers approximately 68% of the keywords found in the job description.

MISSING KEYWORDS: Consider adding terms like "stakeholder management", "KPI reporting", "process optimisation", and "cross-functional collaboration" where relevant.

FORMATTING: Your resume structure looks clean. Ensure all section headings are standard (e.g. "Work Experience", "Education", "Skills") for optimal ATS parsing.

RECOMMENDATIONS:
• Quantify achievements with percentages, numbers, or timeframes.
• Use active verbs like "Led", "Developed", "Implemented", "Increased".
• Keep your resume to 1–2 pages maximum.
• Avoid tables, text boxes, or graphics that ATS systems cannot parse.

OVERALL: Your resume is a good foundation. Incorporating the missing keywords and adding measurable outcomes will significantly improve your ATS compatibility.
`.trim();

// ─── Dynamic Fallback Router ──────────────────────────────────────────────────

export function getFallbackContent(label: string): string {
    const l = label.toLowerCase();
    
    if (l.includes("interview")) return JSON.stringify(FALLBACK_INTERVIEW_QUESTIONS);
    if (l.includes("tailor")) return JSON.stringify(FALLBACK_TAILORING);
    if (l.includes("ats")) return FALLBACK_ATS_ANALYSIS;
    if (l.includes("cover")) return FALLBACK_COVER_LETTER;
    if (l.includes("summary")) return FALLBACK_SUMMARY;
    if (l.includes("experience")) return FALLBACK_EXPERIENCE;
    if (l.includes("skills")) return FALLBACK_SKILLS;
    
    // Resume parsing fallback
    if (l.includes("parse") || l.includes("resume")) {
        return JSON.stringify({
            personalInfo: { name: "Demo User", title: "Software Engineer", email: "demo@example.com", phone: "+1234567890", summary: FALLBACK_SUMMARY },
            education: [{ school: "Demo University", degree: "B.S. Computer Science", year: "2023" }],
            experience: [{ company: "Tech Corp", role: "Software Developer", duration: "2021 - Present", description: FALLBACK_EXPERIENCE }],
            skills: FALLBACK_SKILLS.split(", ").map(s => s.trim()),
            certifications: [],
            hobbies: []
        });
    }

    return "Service temporarily unavailable. Please try again later.";
}

