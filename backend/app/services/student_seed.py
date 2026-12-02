"""Idempotent seed catalog for Stage 3 skills, mock drive banks, and approved companies.

Seeds only legitimate structural reference data (normalized skills, versioned
mock-drive question banks, and verified sample target-role criteria). Never
fabricates student profile data or assessment scores.
"""

from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.college import College, Department
from app.models.company import Company
from app.models.learning import Assessment, AssessmentQuestion
from app.models.placement import (
    DriveEligibilityRule,
    JobEligibility,
    JobOpening,
    JobSkill,
    PlacementDrive,
)
from app.models.student import Skill

_DEFAULT_SKILLS = [
    ("Python", "python", "Programming Languages", "ESCO:python"),
    ("SQL", "sql", "Databases", "ESCO:sql"),
    ("JavaScript", "javascript", "Programming Languages", "ESCO:javascript"),
    ("TypeScript", "typescript", "Programming Languages", "ESCO:typescript"),
    ("React", "react", "Web Development", "ESCO:react"),
    ("FastAPI", "fastapi", "Backend Development", "ESCO:fastapi"),
    ("Data Structures & Algorithms", "data structures & algorithms", "CS Fundamentals", "ESCO:dsa"),
    ("Git", "git", "Developer Tools", "ESCO:git"),
    ("Docker", "docker", "Cloud & DevOps", "ESCO:docker"),
    ("System Design", "system design", "Architecture", "ESCO:system_design"),
    ("Java", "java", "Programming Languages", "ESCO:java"),
    ("C++", "c++", "Programming Languages", "ESCO:cpp"),
    ("Operating Systems", "operating systems", "CS Fundamentals", "ESCO:os"),
    ("DBMS", "dbms", "CS Fundamentals", "ESCO:dbms"),
    ("Problem Solving", "problem solving", "Core Skills", "ESCO:problem_solving"),
]

_APTITUDE_BANK = [
    ("Quantitative", "easy", "What is 15% of 240?", ["32", "36", "38", "40"], 1),
    ("Quantitative", "easy", "A train 120m long crosses a pole in 6 seconds. Speed in m/s?", ["15", "18", "20", "24"], 2),
    ("Quantitative", "medium", "If x + 1/x = 5, what is x^2 + 1/x^2?", ["21", "23", "25", "27"], 1),
    ("Quantitative", "medium", "Ratio of A:B is 3:4 and B:C is 2:5. Find A:C.", ["3:10", "6:15", "3:5", "4:10"], 0),
    ("Quantitative", "hard", "A sum doubles in 5 years at simple interest. Rate per annum?", ["10%", "15%", "20%", "25%"], 2),
    ("Quantitative", "medium", "Probability of getting sum 7 when rolling two fair dice?", ["1/6", "1/12", "5/36", "7/36"], 0),
    ("Quantitative", "easy", "Average of first 10 natural numbers is:", ["5", "5.5", "6", "6.5"], 1),
    ("Quantitative", "medium", "Pipe A fills a tank in 10h, B in 15h. Together how many hours?", ["5", "6", "7.5", "8"], 1),
    ("Quantitative", "hard", "In how many ways can 5 distinct books be arranged on a shelf?", ["60", "100", "120", "240"], 2),
    ("Quantitative", "medium", "If cost price is 80 and selling price is 100, profit % is:", ["20%", "25%", "30%", "15%"], 1),
    ("Logical", "easy", "Find the next number: 2, 6, 12, 20, 30, ?", ["38", "40", "42", "44"], 2),
    ("Logical", "medium", "If ALL PENS are BOOKS and NO BOOK is PAPER, then:", ["Some pens are paper", "No pen is paper", "All paper are pens", "Cannot say"], 1),
    ("Logical", "easy", "Odd one out: 16, 25, 36, 48, 64", ["16", "36", "48", "64"], 2),
    ("Logical", "medium", "A is B's sister, C is B's mother, D is C's father. A is D's:", ["Granddaughter", "Daughter", "Aunt", "Sister"], 0),
    ("Logical", "hard", "Clock shows 3:15. Angle between hour and minute hands?", ["0 deg", "7.5 deg", "15 deg", "22.5 deg"], 1),
    ("Logical", "medium", "If CAT = 24, DOG = 26, then BAT = ?", ["21", "22", "23", "24"], 2),
    ("Logical", "easy", "Next in series: A, C, F, J, O, ?", ["T", "U", "V", "W"], 1),
    ("Logical", "medium", "Pointing to a photo, Ram says 'He is the son of my father's only son'. Who is it?", ["Brother", "Son", "Cousin", "Father"], 1),
    ("Verbal", "easy", "Choose the synonym of 'Concise':", ["Verbose", "Brief", "Vague", "Complex"], 1),
    ("Verbal", "easy", "Choose the antonym of 'Transparent':", ["Clear", "Opaque", "Lucid", "Honest"], 1),
    ("Verbal", "medium", "Identify the correctly spelled word:", ["Accomodate", "Accommodate", "Acommodate", "Accommadate"], 1),
    ("Verbal", "medium", "Fill in: Neither the students nor the teacher ___ present.", ["were", "was", "are", "have"], 1),
    ("CS Fundamentals", "easy", "Time complexity of binary search on a sorted array of size n:", ["O(n)", "O(log n)", "O(n log n)", "O(1)"], 1),
    ("CS Fundamentals", "medium", "Which data structure operates in FIFO order?", ["Stack", "Queue", "Heap", "Trie"], 1),
    ("CS Fundamentals", "medium", "Which SQL clause filters grouped rows?", ["WHERE", "HAVING", "ORDER BY", "DISTINCT"], 1),
    ("CS Fundamentals", "medium", "Which normal form removes transitive functional dependencies?", ["1NF", "2NF", "3NF", "BCNF"], 2),
    ("CS Fundamentals", "easy", "Which HTTP status code represents 'Unauthorized / Authentication required'?", ["200", "401", "403", "404"], 1),
    ("CS Fundamentals", "medium", "In OS, which condition is NOT one of Coffman's deadlock conditions?", ["Mutual Exclusion", "Hold and Wait", "Preemption", "Circular Wait"], 2),
    ("CS Fundamentals", "hard", "Worst-case time complexity of QuickSort is:", ["O(n log n)", "O(n)", "O(n^2)", "O(log n)"], 2),
    ("CS Fundamentals", "medium", "Which protocol provides reliable, ordered byte-stream delivery?", ["UDP", "TCP", "ICMP", "ARP"], 1),
    ("CS Fundamentals", "easy", "Which SQL keyword prevents duplicate rows in SELECT output?", ["UNIQUE", "DISTINCT", "GROUP", "ONLY"], 1),
    ("CS Fundamentals", "medium", "Minimum number of stacks needed to implement a queue:", ["1", "2", "3", "4"], 1),
    ("CS Fundamentals", "hard", "Which tree guarantees O(log n) worst-case height for lookups?", ["BST", "AVL Tree", "Trie", "B-Tree only"], 1),
    ("Quantitative", "easy", "Square root of 1444 is:", ["36", "38", "42", "34"], 1),
    ("Logical", "medium", "If today is Monday, what day will it be after 61 days?", ["Friday", "Saturday", "Sunday", "Thursday"], 1),
]


def seed_stage3_catalog(db: Session) -> None:
    """Seed normalized skills, mock-drive banks, and sample approved opportunities."""
    skill_map: dict[str, Skill] = {}
    for name, norm, category, tax in _DEFAULT_SKILLS:
        existing = db.scalar(select(Skill).where(Skill.normalized_name == norm))
        if existing is None:
            existing = Skill(name=name, normalized_name=norm, category=category, taxonomy_code=tax)
            db.add(existing)
            db.flush()
        skill_map[norm] = existing

    # Seed Aptitude Bank (35 questions, 30 sampled per attempt)
    apt_assessment = db.scalar(
        select(Assessment).where(Assessment.assessment_type == "aptitude", Assessment.version == "v1.0")
    )
    if apt_assessment is None:
        apt_assessment = Assessment(
            title="Mock Placement Drive — Round 1: Aptitude",
            assessment_type="aptitude",
            target_role="General",
            description="30 randomized quantitative, logical, verbal, and CS fundamentals questions.",
            duration_minutes=30,
            total_marks=30.0,
            version="v1.0",
        )
        db.add(apt_assessment)
        db.flush()
        for idx, (topic, diff, prompt, options, correct_idx) in enumerate(_APTITUDE_BANK, start=1):
            db.add(
                AssessmentQuestion(
                    assessment_id=apt_assessment.id,
                    question_type="mcq",
                    topic=topic,
                    difficulty=diff,
                    question_data={
                        "prompt": prompt,
                        "options": options,
                        "correct_index": correct_idx,
                    },
                    marks=1.0,
                    sequence_order=idx,
                )
            )

    # Seed Machine Test (2 coding questions, 10 marks each)
    coding_assessment = db.scalar(
        select(Assessment).where(Assessment.assessment_type == "coding", Assessment.version == "v1.0")
    )
    if coding_assessment is None:
        coding_assessment = Assessment(
            title="Mock Placement Drive — Round 2: Machine Test",
            assessment_type="coding",
            target_role="General",
            description="2 coding problems worth 10 marks each evaluated via isolated runner.",
            duration_minutes=60,
            total_marks=20.0,
            version="v1.0",
        )
        db.add(coding_assessment)
        db.flush()
        db.add_all(
            [
                AssessmentQuestion(
                    assessment_id=coding_assessment.id,
                    question_type="coding",
                    topic="Arrays & Hashing",
                    difficulty="easy",
                    question_data={
                        "title": "Two Sum Indices",
                        "prompt": "Given an integer array nums and target, return indices of two numbers adding up to target.",
                        "sample_cases": [{"input": "nums=[2,7,11,15], target=9", "output": "[0, 1]"}],
                        "hidden_cases_count": 4,
                        "starter_python": "def two_sum(nums, target):\n    # Write your solution\n    pass\n",
                    },
                    marks=10.0,
                    sequence_order=1,
                ),
                AssessmentQuestion(
                    assessment_id=coding_assessment.id,
                    question_type="coding",
                    topic="SQL & Data Processing",
                    difficulty="medium",
                    question_data={
                        "title": "Top-K Frequent Skills",
                        "prompt": "Given a list of skill tags, return the k most frequent normalized tags in descending order.",
                        "sample_cases": [{"input": "skills=['sql','python','sql'], k=1", "output": "['sql']"}],
                        "hidden_cases_count": 4,
                        "starter_python": "def top_k_skills(skills, k):\n    # Write your solution\n    pass\n",
                    },
                    marks=10.0,
                    sequence_order=2,
                ),
            ]
        )

    # Seed Interview Round
    interview_assessment = db.scalar(
        select(Assessment).where(Assessment.assessment_type == "interview", Assessment.version == "v1.0")
    )
    if interview_assessment is None:
        interview_assessment = Assessment(
            title="Mock Placement Drive — Round 3: Technical & Project Interview",
            assessment_type="interview",
            target_role="General",
            description="Structured technical, project walkthrough, and scenario rubric.",
            duration_minutes=30,
            total_marks=25.0,
            version="v1.0",
        )
        db.add(interview_assessment)
        db.flush()
        interview_qs = [
            ("Architecture & Projects", "Walk through your strongest project: problem, architecture, and a technical trade-off you made."),
            ("Databases & SQL", "Explain how database indexes improve read queries and what write overhead they introduce."),
            ("Backend & APIs", "How do you prevent unauthorized cross-tenant access in a REST API?"),
            ("Problem Solving", "Describe how you debugged a subtle bug using logs, tests, or reproduction steps."),
            ("System Scenario", "Your API endpoint latency spikes under load. Walk through your diagnostic checklist."),
        ]
        for idx, (topic, prompt) in enumerate(interview_qs, start=1):
            db.add(
                AssessmentQuestion(
                    assessment_id=interview_assessment.id,
                    question_type="interview",
                    topic=topic,
                    difficulty="medium",
                    question_data={
                        "prompt": prompt,
                        "rubric": ["Clarity", "Technical Depth", "Trade-offs / Evidence"],
                    },
                    marks=5.0,
                    sequence_order=idx,
                )
            )

    # Seed verified sample target companies + jobs if none exist
    if db.scalar(select(JobOpening)) is None:
        c1 = db.scalar(select(Company).where(Company.name == "CloudScale Systems"))
        if c1 is None:
            c1 = Company(
                name="CloudScale Systems",
                industry="Cloud & SaaS",
                website="https://cloudscale.example.com",
                description="Verified campus hiring partner for backend and platform engineering roles.",
                headquarters="Bengaluru",
                verification_status="verified",
            )
            db.add(c1)
            db.flush()
        c2 = db.scalar(select(Company).where(Company.name == "FinPulse Technologies"))
        if c2 is None:
            c2 = Company(
                name="FinPulse Technologies",
                industry="FinTech",
                website="https://finpulse.example.com",
                description="Verified campus partner building payment and data analytics systems.",
                headquarters="Pune",
                verification_status="verified",
            )
            db.add(c2)
            db.flush()
        c3 = db.scalar(select(Company).where(Company.name == "DataPulse AI"))
        if c3 is None:
            c3 = Company(
                name="DataPulse AI",
                industry="AI & Analytics",
                website="https://datapulse.example.com",
                description="Verified campus hiring partner for applied data and ML engineering roles.",
                headquarters="Hyderabad",
                verification_status="verified",
            )
            db.add(c3)
            db.flush()

        j1 = JobOpening(
            company_id=c1.id,
            title="Backend Developer",
            description="Build modular FastAPI services, SQL schemas, and containerized deployments.",
            employment_type="full_time",
            location="Bengaluru (Hybrid)",
            salary_min=8.0,
            salary_max=12.0,
            graduation_year=2027,
            status="published",
        )
        j2 = JobOpening(
            company_id=c2.id,
            title="Full-Stack Engineer",
            description="Develop React/TypeScript interfaces and Python/SQL APIs.",
            employment_type="full_time",
            location="Pune (On-site)",
            salary_min=7.5,
            salary_max=11.0,
            graduation_year=2027,
            status="published",
        )
        j3 = JobOpening(
            company_id=c3.id,
            title="Data & Platform Engineer",
            description="Design SQL pipelines, Python data services, and distributed system workflows.",
            employment_type="full_time",
            location="Hyderabad (Hybrid)",
            salary_min=9.0,
            salary_max=14.0,
            graduation_year=2027,
            status="published",
        )
        db.add_all([j1, j2, j3])
        db.flush()

        for norm, req_type in [("python", "mandatory"), ("sql", "mandatory"), ("fastapi", "mandatory"), ("docker", "preferred"), ("git", "preferred")]:
            db.add(JobSkill(job_id=j1.id, skill_id=skill_map[norm].id, requirement_type=req_type))
        for norm, req_type in [("typescript", "mandatory"), ("react", "mandatory"), ("sql", "mandatory"), ("python", "preferred")]:
            db.add(JobSkill(job_id=j2.id, skill_id=skill_map[norm].id, requirement_type=req_type))
        for norm, req_type in [("python", "mandatory"), ("sql", "mandatory"), ("system design", "mandatory"), ("data structures & algorithms", "preferred")]:
            db.add(JobSkill(job_id=j3.id, skill_id=skill_map[norm].id, requirement_type=req_type))

        db.add(JobEligibility(job_id=j1.id, rule_type="cgpa", operator=">=", expected_value={"min_cgpa": 7.0}))
        db.add(JobEligibility(job_id=j2.id, rule_type="cgpa", operator=">=", expected_value={"min_cgpa": 6.5}))
        db.add(JobEligibility(job_id=j3.id, rule_type="cgpa", operator=">=", expected_value={"min_cgpa": 7.5}))

        # Attach published sample placement drives to any existing active college
        college = db.scalar(select(College))
        if college is not None and db.scalar(select(PlacementDrive)) is None:
            dept = db.scalar(select(Department).where(Department.college_id == college.id))
            d1 = PlacementDrive(
                college_id=college.id,
                company_id=c1.id,
                job_id=j1.id,
                title="CloudScale Systems — Backend Developer Campus Drive",
                description="Campus placement drive for 2027 batch Backend Developer openings.",
                application_open_at=datetime.now(UTC) - timedelta(days=2),
                application_deadline=datetime.now(UTC) + timedelta(days=14),
                drive_date=datetime.now(UTC) + timedelta(days=21),
                status="published",
            )
            d2 = PlacementDrive(
                college_id=college.id,
                company_id=c2.id,
                job_id=j2.id,
                title="FinPulse Technologies — Full-Stack Campus Drive",
                description="Campus placement drive for 2027 batch Full-Stack Engineer openings.",
                application_open_at=datetime.now(UTC) - timedelta(days=1),
                application_deadline=datetime.now(UTC) + timedelta(days=18),
                drive_date=datetime.now(UTC) + timedelta(days=25),
                status="published",
            )
            db.add_all([d1, d2])
            db.flush()
            db.add(
                DriveEligibilityRule(
                    drive_id=d1.id,
                    rule_version=1,
                    criteria={
                        "min_cgpa": 7.0,
                        "max_active_backlogs": 0,
                        "allowed_department_ids": [dept.id] if dept else [],
                        "required_verified_skills": ["python", "sql"],
                    },
                    change_summary="Initial v1.0 TPO eligibility rules",
                )
            )
            db.add(
                DriveEligibilityRule(
                    drive_id=d2.id,
                    rule_version=1,
                    criteria={
                        "min_cgpa": 6.5,
                        "max_active_backlogs": 0,
                        "allowed_department_ids": [dept.id] if dept else [],
                        "required_verified_skills": ["typescript", "react"],
                    },
                    change_summary="Initial v1.0 TPO eligibility rules",
                )
            )

    db.commit()
