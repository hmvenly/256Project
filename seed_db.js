const bcrypt = require("bcrypt");
const db = require("./config/db");

const seedDatabase = async () => {
  try {
    const hashedPassword = await bcrypt.hash("123456", 10);

    await db.query(`
      INSERT IGNORE INTO departments (id, name) VALUES
      (1, 'Computer Technology and Information Systems (CTIS)'),
      (2, 'Computer Engineering (CS)'),
      (3, 'Industrial Engineering (IE)'),
      (4, 'Management (MAN)')
    `);

    await db.query(`
      INSERT IGNORE INTO sectors (id, name) VALUES
      (1, 'Software'), (2, 'Defense'), (3, 'Banking'),
      (4, 'Retail'), (5, 'Telecommunications'), (6, 'Consulting')
    `);

    await db.query("INSERT IGNORE INTO admins (email, password) VALUES (?, ?)",
      ["admin@bilkent.edu.tr", hashedPassword]);

    await db.query(`
      INSERT IGNORE INTO companies (id, company_name, rep_name, email, password, interview_language, description, quota, min_cgpa) VALUES
      (101, 'Demo Software', 'Deniz Demo', 'software@example.com', ?, 'English', 'Software development.', 2, 3.00),
      (102, 'Demo Bank', 'Mert Demo', 'bank@example.com', ?, 'Turkish', 'Banking and financial technology.', 2, 2.50),
      (103, 'Demo Retail', 'Ece Demo', 'retail@example.com', ?, 'English', 'Retail and e-commerce.', 2, NULL)
    `, [hashedPassword, hashedPassword, hashedPassword]);

    await db.query(`
      INSERT IGNORE INTO company_sectors (company_id, sector_id) VALUES
      (101, 1), (101, 2), (102, 1), (102, 3), (103, 4), (103, 6)
    `);
    await db.query(`
      INSERT IGNORE INTO company_departments (company_id, department_id) VALUES
      (101, 1), (101, 2), (102, 1), (102, 4), (103, 3), (103, 4)
    `);

    await db.query(`
      INSERT IGNORE INTO students (id, name, surname, email, password, department_id, cgpa, interview_language, evaluation_score, cv_path) VALUES
      ('90000001','Deniz','Demo','demo1@ug.bilkent.edu.tr',?,1,3.45,'English',92,'/uploads/cvs/demo1.pdf'),
      ('90000002','Ece','Demo','demo2@ug.bilkent.edu.tr',?,1,3.30,'Turkish',88,'/uploads/cvs/demo2.pdf'),
      ('90000003','Mert','Demo','demo3@ug.bilkent.edu.tr',?,2,2.95,'English',95,'/uploads/cvs/demo3.pdf'),
      ('90000004','Ada','Demo','demo4@ug.bilkent.edu.tr',?,3,3.10,'English',84,NULL),
      ('90000005','Can','Demo','demo5@ug.bilkent.edu.tr',?,4,2.80,'Turkish',90,NULL),
      ('90000006','Selin','Demo','demo6@ug.bilkent.edu.tr',?,2,3.60,'English',80,NULL),
      ('90000007','Eren','Demo','demo7@ug.bilkent.edu.tr',?,4,3.20,'English',78,NULL),
      ('90000008','Duru','Demo','demo8@ug.bilkent.edu.tr',?,1,3.40,'Turkish',NULL,NULL)
    `, Array(8).fill(hashedPassword));

    await db.query(`
      INSERT IGNORE INTO student_sectors (student_id, sector_id) VALUES
      ('90000001',1), ('90000001',2),
      ('90000002',1), ('90000002',3),
      ('90000003',1), ('90000003',2),
      ('90000004',4), ('90000004',6),
      ('90000005',3), ('90000005',4),
      ('90000006',1), ('90000006',5),
      ('90000007',4), ('90000007',6),
      ('90000008',1), ('90000008',3)
    `);

    console.log("Demo data added. Password for demo accounts: 123456");
    process.exit(0);
  } catch (error) {
    console.error("Seed error:", error);
    process.exit(1);
  }
};

seedDatabase();
