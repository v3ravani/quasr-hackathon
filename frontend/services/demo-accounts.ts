export interface DemoAccount {
  id: "student" | "college" | "company";
  label: string;
  roleLabel: string;
  email: string;
  password: string;
  dashboardPath: "/student" | "/college" | "/company";
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: "student",
    label: "Login as Student",
    roleLabel: "Student (Rahul Jain)",
    email: "student.demo@techu.edu",
    password: "DemoPassword123!",
    dashboardPath: "/student",
  },
  {
    id: "college",
    label: "Login as College / T&P",
    roleLabel: "College T&P Officer",
    email: "college.demo@techu.edu",
    password: "DemoPassword123!",
    dashboardPath: "/college",
  },
  {
    id: "company",
    label: "Login as Company",
    roleLabel: "Company Recruiter",
    email: "company.demo@cloudscale.io",
    password: "DemoPassword123!",
    dashboardPath: "/company",
  },
];
