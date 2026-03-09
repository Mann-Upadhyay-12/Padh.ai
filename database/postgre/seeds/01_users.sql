-- Insert a default college for placeholders
INSERT INTO colleges (college_id, name, slug, domain)
VALUES ('00000000-0000-0000-0000-000000000000', 'Default College', 'default-college', 'example.edu')
ON CONFLICT (college_id) DO NOTHING;

-- Insert an admin user
INSERT INTO users (email, password_hash, first_name, last_name, role, college_id)
VALUES ('admin@example.com', '$2b$12$LQv3c1VGLszjNL0iZSlLlT5wjm3vu8.W_LqvZM-zLMFoDC1axuNch', 'Admin', 'User', 'admin', '00000000-0000-0000-0000-000000000000')
ON CONFLICT (email) DO NOTHING;
