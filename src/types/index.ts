export interface PersonalInfo {
    name: string;
    title: string;
    email: string;
    phone: string;
    summary: string;
}

export interface Education {
    school: string;
    degree: string;
    year: string;
}

export interface Experience {
    company: string;
    role: string;
    duration: string;
    description: string;
}

export interface Certification {
    name: string;
    url: string;
}

export interface ResumeData {
    personalInfo: PersonalInfo;
    education: Education[];
    experience: Experience[];
    skills: string[];
    certifications: Certification[];
    hobbies: string[];
}

export interface Document {
    _id: string;
    userId: string;
    type: 'resume' | 'cover-letter';
    name: string;
    content: ResumeData | Record<string, unknown>;
    templateId: string;
    pdfUrl?: string;
    createdAt: string;
    updatedAt: string;
}

export interface InterviewQuestion {
    id: number;
    text: string;
    options?: string[];
    correctAnswer?: string;
    aiFeedback?: string;
}
