-- Seed Master Course in Content Service
INSERT INTO courses (id, name, description, visibility, progress, updated_at)
VALUES (
    'c12ce55d-ac6e-47c4-9b97-0ce34a34a050',
    'Quantum Physics Masterclass',
    'Master the fundamentals of quantum mechanics, from wave-particle duality to quantum entanglement.',
    'public',
    0,
    NOW()
) ON CONFLICT (id) DO UPDATE 
SET name = EXCLUDED.name, description = EXCLUDED.description;

-- Seed Master session in Session Service
INSERT INTO teacher_sessions (session_id, teacher_id, title, description, session_code, session_type, status, college_id)
VALUES (
    'c12ce55d-ac6e-47c4-9b97-0ce34a34a050',
    '00000000-0000-0000-0000-000000000000',
    'Quantum Physics Masterclass',
    'Master the fundamentals of quantum mechanics, from wave-particle duality to quantum entanglement.',
    'QUANTUM101',
    'progressive',
    'active',
    '00000000-0000-0000-0000-000000000000'
)
ON CONFLICT (session_id) DO UPDATE 
SET title = EXCLUDED.title, description = EXCLUDED.description;

-- Add a Topic
INSERT INTO topics (id, name, "orderIndex", progress, course_id)
VALUES (
    '11111111-1111-1111-1111-111111111111',
    'Fundamentals of Wave Mechanics',
    0,
    'not_started',
    'c12ce55d-ac6e-47c4-9b97-0ce34a34a050'
) ON CONFLICT (id) DO NOTHING;

-- Add a PDF for the topic
INSERT INTO pdfs (id, filename, url, pages, topic_id)
VALUES (
    '22222222-2222-2222-2222-222222222222',
    'Introduction to Quantum Physics.pdf',
    'https://www.feynmanlectures.caltech.edu/III_01.html',
    42,
    '11111111-1111-1111-1111-111111111111'
) ON CONFLICT (id) DO NOTHING;

-- Enroll the stub user
INSERT INTO student_enrollments (enrollment_id, student_id, teacher_session_id, status)
VALUES (
    gen_random_uuid(),
    '00000000-0000-0000-0000-000000000000',
    'c12ce55d-ac6e-47c4-9b97-0ce34a34a050',
    'active'
) ON CONFLICT DO NOTHING;
