<?php

declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

$pdo = getDbConnection();

// 1. Ensure programmes.level_type supports all qualification types (DDL before transaction)
$colInfo = $pdo->query("SHOW COLUMNS FROM programmes LIKE 'level_type'")->fetch(PDO::FETCH_ASSOC);
if ($colInfo && stripos((string) $colInfo['Type'], 'enum(') !== false) {
    $pdo->exec("ALTER TABLE programmes MODIFY COLUMN level_type VARCHAR(60) NOT NULL");
}

$pdo->beginTransaction();

try {

    // 2. Ensure programme level families exist (idempotent by slug)
    $programmeFamilies = [
        [
            'slug' => 'bachelors-degree-programmes',
            'name' => "Bachelor's Degree Programmes",
            'level_type' => "Bachelor's Degree",
            'summary' => 'Three-year undergraduate degree pathways across Business, Technology, Finance, Communication, Engineering, and Healthcare (demo catalogue).',
            'eligibility_overview' => 'Higher secondary completion (10+2 or equivalent), subject to institutional confirmation.',
        ],
        [
            'slug' => 'masters-degree-programmes',
            'name' => "Master's Degree Programmes",
            'level_type' => "Master's Degree",
            'summary' => 'Two-year postgraduate master’s programmes in AI & Machine Learning, Renewable Energy, Education, and Corporate Law (demo catalogue).',
            'eligibility_overview' => "Recognised bachelor's degree in a relevant discipline, subject to institutional confirmation.",
        ],
        [
            'slug' => 'pg-diploma-detail-programmes',
            'name' => 'Postgraduate Diploma (PG Diploma)',
            'level_type' => 'PG Diploma',
            'summary' => 'Focused 12-month postgraduate specialist diplomas in Investment & Risk Analysis and Public Health (demo catalogue).',
            'eligibility_overview' => "Recognised bachelor's degree or equivalent qualification, subject to institutional confirmation.",
        ],
        [
            'slug' => 'professional-certificate-programmes',
            'name' => 'Professional Certificate Programmes',
            'level_type' => 'Professional Certificate',
            'summary' => '6-month career-focused certificates in Project Leadership, Applied Generative AI, Visual Design, and Instructional Design (demo catalogue).',
            'eligibility_overview' => 'Open to graduates and working professionals building specialised skills (demo catalogue).',
        ],
        [
            'slug' => 'short-term-skill-courses',
            'name' => 'Short-Term & Skill Development Courses',
            'level_type' => 'Short Course',
            'summary' => '3-to-4-month applied skill sprints in Full-Stack Web Engineering and Performance Marketing (demo catalogue).',
            'eligibility_overview' => 'Open to learners seeking practical, project-based upskilling (demo catalogue).',
        ],
    ];

    $findProg = $pdo->prepare('SELECT id FROM programmes WHERE slug = :slug LIMIT 1');
    $insertProg = $pdo->prepare(
        'INSERT INTO programmes (slug, name, level_type, summary, eligibility_overview, is_sample_catalog)
         VALUES (:slug, :name, :level_type, :summary, :eligibility_overview, 1)'
    );

    $programmeIds = [];
    foreach ($pdo->query('SELECT id, level_type FROM programmes')->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $programmeIds[$row['level_type']] = (int) $row['id'];
    }

    foreach ($programmeFamilies as $fam) {
        $findProg->execute([':slug' => $fam['slug']]);
        $existingId = $findProg->fetchColumn();
        if ($existingId) {
            $programmeIds[$fam['level_type']] = (int) $existingId;
        } else {
            $insertProg->execute([
                ':slug' => $fam['slug'],
                ':name' => $fam['name'],
                ':level_type' => $fam['level_type'],
                ':summary' => $fam['summary'],
                ':eligibility_overview' => $fam['eligibility_overview'],
            ]);
            $programmeIds[$fam['level_type']] = (int) $pdo->lastInsertId();
        }
    }

    // Load universities map
    $universities = [];
    foreach ($pdo->query('SELECT id, name FROM universities')->fetchAll(PDO::FETCH_ASSOC) as $u) {
        $universities[(int) $u['id']] = (string) $u['name'];
    }

    // 3. 20 demo programmes across all 10 required fields
    $demoCourses = [
        // Business & Management
        [
            'slug' => 'bba-global-business-operations',
            'title' => "Bachelor's Degree in Global Business Operations",
            'university_id' => 2,
            'level' => "Bachelor's Degree",
            'field' => 'Business & Management',
            'duration_months' => 36,
            'fee_inr' => 135000,
            'badge_tag' => 'New',
            'short_description' => 'Develop foundational skills in international trade, supply chain coordination, organisational behaviour, and enterprise operations.',
        ],
        [
            'slug' => 'certificate-strategic-project-leadership',
            'title' => 'Professional Certificate in Strategic Project Leadership',
            'university_id' => 4,
            'level' => 'Professional Certificate',
            'field' => 'Business & Management',
            'duration_months' => 6,
            'fee_inr' => 48000,
            'badge_tag' => 'Trending',
            'short_description' => 'Master agile delivery, stakeholder alignment, risk planning, and cross-functional programme execution in six months.',
        ],
        // Technology & Computer Science
        [
            'slug' => 'bsc-computer-science-cloud-systems',
            'title' => 'B.Sc. in Computer Science & Cloud Systems',
            'university_id' => 3,
            'level' => "Bachelor's Degree",
            'field' => 'Technology & Computer Science',
            'duration_months' => 36,
            'fee_inr' => 148000,
            'badge_tag' => 'Trending',
            'short_description' => 'Build strong computer science foundations across algorithms, distributed systems, databases, and cloud-native software architecture.',
        ],
        [
            'slug' => 'short-course-full-stack-web-engineering',
            'title' => 'Full-Stack Web Engineering Skill Track',
            'university_id' => 3,
            'level' => 'Short Course',
            'field' => 'Technology & Computer Science',
            'duration_months' => 4,
            'fee_inr' => 36000,
            'badge_tag' => 'New',
            'short_description' => 'Design and ship responsive web applications, REST APIs, and relational databases through guided weekly coding sprints.',
        ],
        // AI & Data Science
        [
            'slug' => 'msc-artificial-intelligence-machine-learning',
            'title' => 'M.Sc. in Artificial Intelligence & Machine Learning',
            'university_id' => 3,
            'level' => "Master's Degree",
            'field' => 'AI & Data Science',
            'duration_months' => 24,
            'fee_inr' => 198000,
            'badge_tag' => 'Trending',
            'short_description' => 'Advance into deep learning, natural language processing, statistical inference, and production ML engineering.',
        ],
        [
            'slug' => 'certificate-applied-generative-ai',
            'title' => 'Professional Certificate in Applied Generative AI',
            'university_id' => 5,
            'level' => 'Professional Certificate',
            'field' => 'AI & Data Science',
            'duration_months' => 6,
            'fee_inr' => 52000,
            'badge_tag' => 'New',
            'short_description' => 'Learn prompt engineering, retrieval-augmented generation, evaluation pipelines, and responsible AI deployment.',
        ],
        // Finance & Accounting
        [
            'slug' => 'bcom-corporate-accounting-auditing',
            'title' => 'B.Com. in Corporate Accounting & Auditing',
            'university_id' => 2,
            'level' => "Bachelor's Degree",
            'field' => 'Finance & Accounting',
            'duration_months' => 36,
            'fee_inr' => 128000,
            'badge_tag' => '',
            'short_description' => 'Gain thorough training in financial reporting, management accounting, taxation frameworks, and internal audit practices.',
        ],
        [
            'slug' => 'pg-diploma-investment-risk-analysis',
            'title' => 'PG Diploma in Investment & Risk Analysis',
            'university_id' => 2,
            'level' => 'PG Diploma',
            'field' => 'Finance & Accounting',
            'duration_months' => 12,
            'fee_inr' => 92000,
            'badge_tag' => 'New',
            'short_description' => 'Analyse equity valuation, fixed-income portfolios, credit risk modelling, and capital market instruments.',
        ],
        // Marketing & Communication
        [
            'slug' => 'ba-digital-media-strategic-communication',
            'title' => 'B.A. in Digital Media & Strategic Communication',
            'university_id' => 4,
            'level' => "Bachelor's Degree",
            'field' => 'Marketing & Communication',
            'duration_months' => 36,
            'fee_inr' => 122000,
            'badge_tag' => '',
            'short_description' => 'Explore brand storytelling, public relations, media planning, and audience research for digital-first organisations.',
        ],
        [
            'slug' => 'short-course-performance-marketing-analytics',
            'title' => 'Performance Marketing & Growth Analytics Sprint',
            'university_id' => 4,
            'level' => 'Short Course',
            'field' => 'Marketing & Communication',
            'duration_months' => 3,
            'fee_inr' => 29000,
            'badge_tag' => 'Trending',
            'short_description' => 'Build practical skills in paid acquisition, conversion rate optimisation, funnel attribution, and campaign analytics.',
        ],
        // Design & Creative Studies
        [
            'slug' => 'diploma-ux-ui-product-design',
            'title' => 'Diploma in UX/UI & Digital Product Design',
            'university_id' => 4,
            'level' => 'Diploma',
            'field' => 'Design & Creative Studies',
            'duration_months' => 12,
            'fee_inr' => 84000,
            'badge_tag' => 'New',
            'short_description' => 'Design human-centred digital interfaces, conduct usability research, and build interactive design systems.',
        ],
        [
            'slug' => 'certificate-visual-brand-motion-design',
            'title' => 'Professional Certificate in Visual Brand & Motion Design',
            'university_id' => 5,
            'level' => 'Professional Certificate',
            'field' => 'Design & Creative Studies',
            'duration_months' => 6,
            'fee_inr' => 45000,
            'badge_tag' => '',
            'short_description' => 'Craft cohesive brand identities, typography systems, and motion graphics for web and digital campaigns.',
        ],
        // Engineering & Technology
        [
            'slug' => 'btech-industrial-automation-iot',
            'title' => "Bachelor's Degree in Industrial Automation & IoT",
            'university_id' => 3,
            'level' => "Bachelor's Degree",
            'field' => 'Engineering & Technology',
            'duration_months' => 36,
            'fee_inr' => 156000,
            'badge_tag' => '',
            'short_description' => 'Study embedded systems, sensor networks, control engineering, and smart manufacturing telemetry.',
        ],
        [
            'slug' => 'msc-renewable-energy-systems-engineering',
            'title' => 'M.Sc. in Renewable Energy Systems Engineering',
            'university_id' => 3,
            'level' => "Master's Degree",
            'field' => 'Engineering & Technology',
            'duration_months' => 24,
            'fee_inr' => 175000,
            'badge_tag' => 'New',
            'short_description' => 'Specialise in solar and wind power integration, energy storage modelling, and sustainable grid engineering.',
        ],
        // Healthcare & Life Sciences
        [
            'slug' => 'bsc-healthcare-management-informatics',
            'title' => 'B.Sc. in Healthcare Management & Clinical Informatics',
            'university_id' => 5,
            'level' => "Bachelor's Degree",
            'field' => 'Healthcare & Life Sciences',
            'duration_months' => 36,
            'fee_inr' => 138000,
            'badge_tag' => 'New',
            'short_description' => 'Prepare for healthcare administration roles combining hospital operations, health data standards, and patient safety systems.',
        ],
        [
            'slug' => 'pg-diploma-public-health-epidemiology',
            'title' => 'PG Diploma in Public Health & Epidemiology',
            'university_id' => 5,
            'level' => 'PG Diploma',
            'field' => 'Healthcare & Life Sciences',
            'duration_months' => 12,
            'fee_inr' => 89000,
            'badge_tag' => '',
            'short_description' => 'Develop capabilities in biostatistics, disease surveillance, health policy analysis, and community programme evaluation.',
        ],
        // Education & Teaching
        [
            'slug' => 'med-digital-pedagogy-curriculum-design',
            'title' => 'Master of Education in Digital Pedagogy & Curriculum Design',
            'university_id' => 5,
            'level' => "Master's Degree",
            'field' => 'Education & Teaching',
            'duration_months' => 24,
            'fee_inr' => 142000,
            'badge_tag' => '',
            'short_description' => 'Lead modern teaching practice with research-backed learning theory, assessment design, and inclusive digital classrooms.',
        ],
        [
            'slug' => 'certificate-instructional-design-edtech',
            'title' => 'Professional Certificate in Instructional Design & EdTech',
            'university_id' => 2,
            'level' => 'Professional Certificate',
            'field' => 'Education & Teaching',
            'duration_months' => 6,
            'fee_inr' => 42000,
            'badge_tag' => 'New',
            'short_description' => 'Create structured online learning experiences, interactive storyboards, and measurable learner assessments.',
        ],
        // Law & Professional Studies
        [
            'slug' => 'llm-corporate-technology-governance',
            'title' => "Master's Degree in Corporate & Technology Law",
            'university_id' => 5,
            'level' => "Master's Degree",
            'field' => 'Law & Professional Studies',
            'duration_months' => 24,
            'fee_inr' => 168000,
            'badge_tag' => 'New',
            'short_description' => 'Examine corporate governance, data protection frameworks, intellectual property, and technology contracting.',
        ],
        [
            'slug' => 'diploma-compliance-regulatory-affairs',
            'title' => 'Diploma in Corporate Compliance & Regulatory Affairs',
            'university_id' => 2,
            'level' => 'Diploma',
            'field' => 'Law & Professional Studies',
            'duration_months' => 12,
            'fee_inr' => 78000,
            'badge_tag' => '',
            'short_description' => 'Build practical expertise in regulatory risk assessments, ethics governance, and statutory reporting controls.',
        ],
        [
            'slug' => 'bdes-interaction-digital-product-design',
            'title' => 'B.Des. in Interaction & Digital Product Design',
            'university_id' => 4,
            'level' => "Bachelor's Degree",
            'field' => 'Design & Creative Studies',
            'duration_months' => 36,
            'fee_inr' => 144000,
            'badge_tag' => 'New',
            'short_description' => 'Develop end-to-end product design foundations across user research, interaction systems, prototyping, and visual craft.',
        ],
        [
            'slug' => 'mdes-human-centred-experience-design',
            'title' => 'M.Des. in Human-Centred Experience Design',
            'university_id' => 3,
            'level' => "Master's Degree",
            'field' => 'Design & Creative Studies',
            'duration_months' => 24,
            'fee_inr' => 164000,
            'badge_tag' => '',
            'short_description' => 'Lead strategic service design, accessibility engineering, and multi-platform experience architecture.',
        ],
        [
            'slug' => 'llb-business-regulatory-law',
            'title' => "Bachelor's Degree in Business & Regulatory Law",
            'university_id' => 1,
            'level' => "Bachelor's Degree",
            'field' => 'Law & Professional Studies',
            'duration_months' => 36,
            'fee_inr' => 136000,
            'badge_tag' => 'New',
            'short_description' => 'Build a strong foundation in commercial contracts, corporate law, dispute resolution, and statutory frameworks.',
        ],
        [
            'slug' => 'certificate-data-privacy-cyber-law',
            'title' => 'Professional Certificate in Data Privacy & Cyber Law',
            'university_id' => 2,
            'level' => 'Professional Certificate',
            'field' => 'Law & Professional Studies',
            'duration_months' => 6,
            'fee_inr' => 46000,
            'badge_tag' => 'Trending',
            'short_description' => 'Master global data protection regulations, cross-border compliance, and digital governance frameworks.',
        ],
        [
            'slug' => 'bed-educational-technology-learning-design',
            'title' => 'Bachelor of Education in Learning Design & EdTech',
            'university_id' => 2,
            'level' => "Bachelor's Degree",
            'field' => 'Education & Teaching',
            'duration_months' => 36,
            'fee_inr' => 118000,
            'badge_tag' => 'New',
            'short_description' => 'Prepare for modern classroom and digital teaching careers with pedagogy, assessment, and educational technology.',
        ],
        [
            'slug' => 'certificate-clinical-data-health-analytics',
            'title' => 'Professional Certificate in Clinical Data & Health Analytics',
            'university_id' => 5,
            'level' => 'Professional Certificate',
            'field' => 'Healthcare & Life Sciences',
            'duration_months' => 6,
            'fee_inr' => 49000,
            'badge_tag' => 'Trending',
            'short_description' => 'Apply health informatics, EHR data standards, and outcomes analytics to improve clinical decision-making.',
        ],
        [
            'slug' => 'certificate-financial-modelling-corporate-treasury',
            'title' => 'Professional Certificate in Financial Modelling & Treasury',
            'university_id' => 2,
            'level' => 'Professional Certificate',
            'field' => 'Finance & Accounting',
            'duration_months' => 6,
            'fee_inr' => 44000,
            'badge_tag' => '',
            'short_description' => 'Build three-statement financial models, DCF valuations, and working-capital treasury dashboards.',
        ],
    ];

    $findCourse = $pdo->prepare('SELECT id FROM courses WHERE slug = :slug LIMIT 1');
    $insertCourse = $pdo->prepare(
        'INSERT INTO courses
            (programme_id, university_id, slug, title, university, level, field, duration_months, hybrid_available, fee_inr, badge_tag, short_description, is_sample_record, status)
         VALUES
            (:programme_id, :university_id, :slug, :title, :university, :level, :field, :duration_months, 0, :fee_inr, :badge_tag, :short_description, 1, :status)'
    );

    $checkPricing = $pdo->prepare('SELECT COUNT(*) FROM course_pricing WHERE course_id = :cid');
    $insertPricing = $pdo->prepare(
        'INSERT INTO course_pricing (course_id, currency, base_fee, discount, additional_charges, is_active)
         VALUES (:course_id, :currency, :base_fee, :discount, 0.00, 1)'
    );

    $inserted = [];
    foreach ($demoCourses as $course) {
        $findCourse->execute([':slug' => $course['slug']]);
        $courseId = $findCourse->fetchColumn();
        if (!$courseId) {
            $progId = $programmeIds[$course['level']] ?? $programmeIds['Diploma'];
            $univId = (int) $course['university_id'];
            $univName = $universities[$univId] ?? 'Northbridge University';
            $insertCourse->execute([
                ':programme_id' => $progId,
                ':university_id' => $univId,
                ':slug' => $course['slug'],
                ':title' => $course['title'],
                ':university' => $univName,
                ':level' => $course['level'],
                ':field' => $course['field'],
                ':duration_months' => $course['duration_months'],
                ':fee_inr' => $course['fee_inr'],
                ':badge_tag' => $course['badge_tag'],
                ':short_description' => $course['short_description'],
                ':status' => 'published',
            ]);
            $courseId = (int) $pdo->lastInsertId();
            $inserted[] = ['id' => $courseId, 'slug' => $course['slug'], 'level' => $course['level'], 'field' => $course['field']];
        } else {
            $courseId = (int) $courseId;
        }

        $checkPricing->execute([':cid' => $courseId]);
        if ((int) $checkPricing->fetchColumn() === 0) {
            $inr = (float) $course['fee_inr'];
            $inrDiscount = $inr >= 100000 ? 10000.0 : ($inr >= 50000 ? 5000.0 : 2500.0);
            $schedules = [
                'INR' => [$inr, $inrDiscount],
                'USD' => [round($inr / 37.5, 0), round($inrDiscount / 37.5, 0)],
                'GBP' => [round($inr / 47.0, 0), round($inrDiscount / 47.0, 0)],
                'EUR' => [round($inr / 41.0, 0), round($inrDiscount / 41.0, 0)],
                'AED' => [round($inr / 10.2, 0), round($inrDiscount / 10.2, 0)],
            ];
            foreach ($schedules as $currency => [$baseFee, $discount]) {
                $insertPricing->execute([
                    ':course_id' => $courseId,
                    ':currency' => $currency,
                    ':base_fee' => $baseFee,
                    ':discount' => $discount,
                ]);
            }
        }
    }

    // Ensure every published course (all 30 catalogue programmes) has an open Spring 2027 (Sample) offering
    $pdo->exec(
        "INSERT IGNORE INTO university_programme_offerings (
            public_id, offering_code, university_id, programme_id, course_id,
            intake_label, study_mode, currency, fee_amount,
            application_start_date, application_deadline, intake_start_date, is_active
         )
         SELECT
            CONCAT('off-', SUBSTRING(SHA2(CONCAT(c.id, ':Spring 2027 (Sample)'), 256), 1, 12)),
            CONCAT('OFF-2027-', LPAD(c.id, 3, '0')),
            COALESCE(c.university_id, 1),
            c.programme_id,
            c.id,
            'Spring 2027 (Sample)',
            IF(c.hybrid_available = 1, 'Online & Hybrid', 'Online'),
            'INR',
            COALESCE(cp.base_fee - cp.discount + cp.additional_charges, c.fee_inr),
            '2026-11-01',
            '2027-03-31',
            '2027-04-15',
            1
         FROM courses c
         LEFT JOIN course_pricing cp ON cp.course_id = c.id AND cp.currency = 'INR' AND cp.is_active = 1
         WHERE c.status = 'published'"
    );

    $pdo->commit();
    echo json_encode([
        'inserted_count' => count($inserted),
        'inserted' => $inserted,
        'total_published' => (int) $pdo->query("SELECT COUNT(*) FROM courses WHERE status = 'published'")->fetchColumn(),
    ], JSON_PRETTY_PRINT);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    fwrite(STDERR, 'Error: ' . $e->getMessage() . PHP_EOL);
    exit(1);
}
