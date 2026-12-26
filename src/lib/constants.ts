export const DEFAULT_SCHOOL_NAME = "रामाधीन सिंह इंटर कॉलेज, बाबूगंज लखनऊ";
export const DEFAULT_PORTAL_TITLE = "गणित शंका समाधान एवं प्रश्नोत्तर पोर्टल";
export const DEFAULT_TEACHER_NAME = "मृदुल अवस्थी (Mradul Awasthi)";
export const DEFAULT_TEACHER_PHONE = "6395504818";

export const CLASS_OPTIONS = [
  "कक्षा 6",
  "कक्षा 7",
  "कक्षा 8",
  "कक्षा 9",
  "कक्षा 10",
  "कक्षा 11",
  "कक्षा 12",
  "अन्य (Other)",
] as const;

export const TOPIC_OPTIONS = [
  "बीजगणित (Algebra)",
  "त्रिकोणमिति (Trigonometry)",
  "कलन (Calculus)",
  "ज्यामिति (Geometry)",
  "निर्देशांक ज्यामिति (Coordinate Geometry)",
  "सांख्यिकी एवं प्रायिकता (Stats & Probability)",
  "संख्या पद्धति / अंकगणित (Arithmetic)",
  "मैट्रिक्स / सारणिक / सदिश",
  "अन्य (Other)",
] as const;

export const SESSION_COOKIE_NAME = "maths_portal_session";
export const SESSION_TTL_DAYS = 30;
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB
