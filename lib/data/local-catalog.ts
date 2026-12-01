import scrapedCourses from "@/data/courses_api.json";
import type { Course, CoursePdf, Level } from "@/lib/types";

type ScrapedModule = {
  id: number;
  description: string;
  moduleType?: string;
};

type ScrapedCourse = {
  id: number;
  name: string;
  fees: number;
  discountedFees: number;
  duration: string;
  review: number;
  courseOverview: string;
  courseModules?: ScrapedModule[];
};

const STAMP = "2026-10-30T00:00:00.000Z";
const courses = scrapedCourses as ScrapedCourse[];

function clean(value: string) {
  return value.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

function categoryFor(name: string) {
  const n = name.toLowerCase();
  if (n.includes("pmp")) return "Project Management";
  if (n.includes("cisa") || n.includes("cism") || n.includes("comptia") || n.includes("security") || n.includes("cysa") || n.includes("casp")) {
    return "Cyber Security";
  }
  if (n.includes("developer") || n.includes("power bi") || n.includes("data factory") || n.includes("dp-203") || n.includes("az-400")) {
    return "Developer";
  }
  return "Cloud";
}

function levelFor(name: string): Level {
  const n = name.toLowerCase();
  if (n.includes("fundamental") || n.includes("az 900") || n.includes("az-900") || n.includes("a+") || n.includes("network+")) {
    return "Beginner";
  }
  if (n.includes("professional") || n.includes("casp") || n.includes("cisa") || n.includes("cism") || n.includes("az-305")) {
    return "Advanced";
  }
  return "Intermediate";
}

function subtitleFor(name: string) {
  const n = name.toLowerCase();
  if (n.includes("pmp")) return "Globally recognized project leadership certification.";
  if (n.includes("solutions architect - associate")) return "Architect secure, resilient, and high-availability systems on AWS.";
  if (n.includes("solutions architect - professional")) return "Enterprise multi-account and hybrid cloud solutions on AWS.";
  if (n.includes("sysops")) return "System operations, automation, and infrastructure health on AWS.";
  if (n.includes("aws certified developer")) return "Build serverless and cloud-native applications on AWS.";
  if (n.includes("aws devops")) return "Continuous integration, delivery, and automated infrastructure on AWS.";
  if (n.includes("az-104")) return "Configure and manage Azure enterprise cloud environments.";
  if (n.includes("az 900") || n.includes("az-900")) return "Foundations of cloud computing and core Azure services.";
  if (n.includes("az-305")) return "Design enterprise-grade infrastructure and governance on Azure.";
  if (n.includes("az-204")) return "Build secure, scalable cloud applications with Azure PaaS.";
  if (n.includes("az-400")) return "Design and implement enterprise DevOps practices using Azure Pipelines.";
  if (n.includes("dp-203")) return "ETL data pipelines and lakehouse analytics on Microsoft Azure.";
  if (n.includes("power bi")) return "Business intelligence, advanced DAX modeling, and visual analytics.";
  if (n.includes("cisa")) return "The globally gold standard for information systems audit and control.";
  if (n.includes("cism")) return "Security management, governance, and enterprise cyber risk.";
  if (n.includes("security+")) return "Core cybersecurity skills to defend enterprise networks and systems.";
  if (n.includes("network+")) return "Foundations of enterprise network engineering and troubleshooting.";
  if (n.includes("a+")) return "Hardware, systems administration, and end-user technical support.";
  if (n.includes("cysa+")) return "Threat intelligence, behavioral analytics, and incident response.";
  if (n.includes("casp+")) return "Enterprise security architecture, engineering, and cryptography.";
  return "Professional certification training from Eminence Career Solution.";
}

function thumbnailFor(name: string) {
  const n = name.toLowerCase();
  if (n.includes("pmp")) return "/courses/pmp-certification.png";
  if (n.includes("solutions architect - associate")) return "/courses/aws-solutions-architect-associate.png";
  if (n.includes("solutions architect - professional")) return "/courses/aws-solutions-architect-professional.png";
  if (n.includes("sysops")) return "/courses/aws-sysops-administrator-associate.png";
  if (n.includes("aws certified developer")) return "/courses/aws-developer-associate.png";
  if (n.includes("aws devops")) return "/courses/aws-devops-certification.png";
  if (n.includes("az-104")) return "/courses/azure-administrator-az-104.png";
  if (n.includes("az 900") || n.includes("az-900")) return "/courses/az-900-azure-fundamentals.png";
  if (n.includes("az-305")) return "/courses/azure-solutions-az-305.png";
  if (n.includes("az-204")) return "/courses/azure-developer-az-204.png";
  if (n.includes("az-400")) return "/courses/azure-devops-az-400.png";
  if (n.includes("dp-203")) return "/courses/azure-data-factory-dp-203.png";
  if (n.includes("power bi")) return "/courses/microsoft-power-bi.png";
  if (n.includes("cisa")) return "/courses/cisa-certification.png";
  if (n.includes("cism")) return "/courses/cism-certification.png";
  if (n.includes("security+")) return "/courses/comptia-security-plus.png";
  if (n.includes("network+")) return "/courses/comptia-network-plus.png";
  if (n.includes("a+")) return "/courses/comptia-a-plus.png";
  if (n.includes("cysa+")) return "/courses/comptia-cysa-plus.png";
  if (n.includes("casp+")) return "/courses/comptia-casp-plus.png";
  return "/courses/pmp-certification.png";
}

function toCourse(item: ScrapedCourse): Course {
  const title = clean(item.name).replace(/\u00ae/g, "®");
  const points = (item.courseModules ?? []).map((module) => clean(module.description)).filter(Boolean);
  const reviews = Number(item.review) || 0;
  return {
    id: String(item.id),
    title,
    description: clean(item.courseOverview),
    thumbnail_url: thumbnailFor(title),
    price: Number(item.discountedFees || item.fees) || 0,
    is_published: true,
    created_by: null,
    created_at: STAMP,
    updated_at: STAMP,
    metadata: {
      subtitle: subtitleFor(title),
      partner: "Eminence Career Solution",
      instructor_name: "Eminence Instructor",
      instructor_title: "Certification mentor",
      instructor_bio: "Industry mentors who teach the official exam domains with labs and practice work.",
      level: levelFor(title),
      rating: 4.8,
      review_count: reviews,
      enrolled_count: reviews,
      duration_label: item.duration || "Self-paced",
      skills: points,
      category: categoryFor(title),
      language: "English",
      learning_points: points,
    },
  };
}

export function localCourses(): Course[] {
  return courses.map(toCourse);
}

export function localCourseById(id: string): Course | null {
  const item = courses.find((course) => String(course.id) === id);
  return item ? toCourse(item) : null;
}

export function localPdfs(courseId: string): CoursePdf[] {
  const item = courses.find((course) => String(course.id) === courseId);
  if (!item) return [];
  return (item.courseModules ?? []).map((module, index) => ({
    id: String(module.id),
    course_id: courseId,
    title: clean(module.description) || `Lesson ${index + 1}`,
    file_path: "",
    sort_order: index + 1,
    module_title: clean(module.moduleType || "Key Features"),
    summary: clean(module.description),
    created_at: STAMP,
  }));
}
