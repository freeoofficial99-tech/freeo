-- Freeo Seed Data
-- Creates demo users and realistic household items

-- Note: In production, profiles are created via Supabase Auth
-- This seed data is for demo/development purposes

-- Insert demo profiles
INSERT INTO profiles (id, name, locality, phone_private, items_passed_on, items_received) VALUES
('11111111-1111-1111-1111-111111111111', 'Priya Sharma', 'KR Puram, Bengaluru', '+91 98765 43210', 3, 2),
('22222222-2222-2222-2222-222222222222', 'Rahul Kumar', 'Coimbatore', '+91 98765 43211', 1, 1),
('33333333-3333-3333-3333-333333333333', 'Anjali Reddy', 'Whitefield, Bengaluru', '+91 98765 43212', 2, 0);

-- Insert sample items
INSERT INTO items (id, giver_id, title, description, category, condition, locality, pickup_window, pickup_instructions_private, images, status, created_at) VALUES

-- Item 1: Study Desk
('a1111111-1111-1111-1111-111111111111',
 '11111111-1111-1111-1111-111111111111',
 'Wooden Study Desk with Drawer',
 'Solid wood study desk in excellent condition. Perfect for students or home office. Dimensions: 120cm x 60cm. Has one large drawer for storage. No damage, just upgrading to a larger desk.',
 'Furniture',
 'Like New',
 'KR Puram, Bengaluru',
 'Weekends, 10 AM - 6 PM',
 'Ground floor apartment, easy access. Building has security gate.',
 ARRAY['https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=800&h=600&fit=crop'],
 'available',
 NOW() - INTERVAL '2 hours'),

-- Item 2: Mixer Grinder
('a2222222-2222-2222-2222-222222222222',
 '22222222-2222-2222-2222-222222222222',
 'Preethi Mixer Grinder - 750W',
 'Barely used mixer grinder with 3 jars. Bought 1 year ago but moving abroad. All jars and blades included. Works perfectly.',
 'Home & Kitchen',
 'Good',
 'RS Puram, Coimbatore',
 'Evenings after 6 PM',
 'Second floor, no lift. Please bring someone to help carry.',
 ARRAY['https://images.unsplash.com/photo-1570222094114-d054a817e56b?w=800&h=600&fit=crop'],
 'available',
 NOW() - INTERVAL '5 hours'),

-- Item 3: Engineering Books
('a3333333-3333-3333-3333-333333333333',
 '33333333-3333-3333-3333-333333333333',
 'Engineering Textbooks - Set of 5',
 'Complete set of Computer Science engineering books: Data Structures, DBMS, Operating Systems, Computer Networks, and Software Engineering. Good condition with minor highlighting.',
 'Books & Study',
 'Good',
 'Whitefield, Bengaluru',
 'Flexible',
 'Available at apartment lobby during evening hours.',
 ARRAY['https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=800&h=600&fit=crop'],
 'available',
 NOW() - INTERVAL '1 day'),

-- Item 4: Kids Bicycle
('a4444444-4444-4444-4444-444444444444',
 '11111111-1111-1111-1111-111111111111',
 'Kids Bicycle (6-9 years)',
 'Hero bicycle for kids, purple color with training wheels. My daughter has outgrown it. Some scratches but mechanically perfect.',
 'Sports & Bicycles',
 'Fair / Needs Minor Repair',
 'KR Puram, Bengaluru',
 'Weekends',
 'Ground floor, can meet at building entrance.',
 ARRAY['https://images.unsplash.com/photo-1517649763962-0c623066013b?w=800&h=600&fit=crop'],
 'available',
 NOW() - INTERVAL '3 hours'),

-- Item 5: Wooden Bookshelf
('a5555555-5555-5555-5555-555555555555',
 '22222222-2222-2222-2222-222222222222',
 '5-Tier Wooden Bookshelf',
 'Sturdy bookshelf, can hold lots of books or showpieces. 180cm height. You need to disassemble and transport yourself. I can help with disassembly.',
 'Furniture',
 'Good',
 'Coimbatore',
 'Weekends 9 AM - 12 PM',
 'Third floor apartment. Tools provided for disassembly.',
 ARRAY['https://images.unsplash.com/photo-1594620302200-9a762244a156?w=800&h=600&fit=crop'],
 'available',
 NOW() - INTERVAL '8 hours'),

-- Item 6: Table Lamp
('a6666666-6666-6666-6666-666666666666',
 '33333333-3333-3333-3333-333333333333',
 'Modern Desk/Table Lamp',
 'Sleek black table lamp with adjustable head. LED bulb included. Perfect working condition.',
 'Home & Kitchen',
 'Like New',
 'Whitefield, Bengaluru',
 'Evenings after 7 PM',
 'Meet at apartment parking area.',
 ARRAY['https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&h=600&fit=crop'],
 'available',
 NOW() - INTERVAL '12 hours'),

-- Item 7: Ceiling Fan
('a7777777-7777-7777-7777-777777777777',
 '11111111-1111-1111-1111-111111111111',
 'Crompton Ceiling Fan - 48 inch',
 'White ceiling fan, 3 years old. Working perfectly, just redecorating with a different style. Buyer must arrange electrician for removal.',
 'Electronics',
 'Good',
 'KR Puram, Bengaluru',
 'Weekdays evenings',
 'Need to coordinate with electrician for safe removal.',
 ARRAY['https://images.unsplash.com/photo-1626806819282-2c1dc01a5e0c?w=800&h=600&fit=crop'],
 'available',
 NOW() - INTERVAL '6 hours'),

-- Item 8: Board Games
('a8888888-8888-8888-8888-888888888888',
 '22222222-2222-2222-2222-222222222222',
 'Board Games Bundle - 3 Games',
 'Monopoly, Scrabble, and Uno. All pieces intact. Great for family game nights!',
 'Kids & Toys',
 'Good',
 'Coimbatore',
 'Flexible - Evenings preferred',
 'Can meet at coffee shop or apartment entrance.',
 ARRAY['https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?w=800&h=600&fit=crop'],
 'available',
 NOW() - INTERVAL '15 hours'),

-- Item 9: Dinnerware Set
('a9999999-9999-9999-9999-999999999999',
 '33333333-3333-3333-3333-333333333333',
 'Ceramic Dinnerware Set for 4',
 'Beautiful white ceramic plates, bowls, and cups for 4 people. One small chip on a plate, rest are perfect.',
 'Home & Kitchen',
 'Good',
 'Whitefield, Bengaluru',
 'Weekends',
 'Ground floor, easy pickup.',
 ARRAY['https://images.unsplash.com/photo-1584990347449-39f208285075?w=800&h=600&fit=crop'],
 'available',
 NOW() - INTERVAL '1 day'),

-- Item 10: Office Chair
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
 '11111111-1111-1111-1111-111111111111',
 'Ergonomic Office Chair',
 'Black mesh office chair with lumbar support and adjustable height. Some wear on armrests but very comfortable for long hours.',
 'Furniture',
 'Fair / Needs Minor Repair',
 'KR Puram, Bengaluru',
 'Weekends',
 'Elevator available, easy transport.',
 ARRAY['https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=800&h=600&fit=crop'],
 'available',
 NOW() - INTERVAL '4 hours'),

-- Item 11: NCERT Books Class 10
('abbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
 '22222222-2222-2222-2222-222222222222',
 'NCERT Textbooks - Class 10 Complete Set',
 'All subjects for Class 10 CBSE. Lightly used with some pencil marks. Perfect for the new academic year.',
 'Books & Study',
 'Good',
 'Coimbatore',
 'Flexible timing',
 'Can deliver within 5km radius.',
 ARRAY['https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&h=600&fit=crop'],
 'available',
 NOW() - INTERVAL '20 hours'),

-- Item 12: Yoga Mat and Blocks
('acccccc-cccc-cccc-cccc-cccccccccccc',
 '33333333-3333-3333-3333-333333333333',
 'Yoga Mat with 2 Blocks',
 'Purple yoga mat (6mm thick) with 2 foam blocks. Barely used, like new condition. Mat comes with carrying strap.',
 'Sports & Bicycles',
 'Like New',
 'Whitefield, Bengaluru',
 'Mornings before 10 AM or evenings',
 'Available at apartment gym area.',
 ARRAY['https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=800&h=600&fit=crop'],
 'available',
 NOW() - INTERVAL '7 hours');
