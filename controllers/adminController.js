const bcrypt = require("bcrypt");
const path = require("path");
const fs = require("fs");
const StudentModel = require("../models/studentModel");
const AdminModel = require("../models/adminModel");

function validCompany(data) {
  const quota = Number(data.quota);
  const cgpa = data.min_cgpa === "" || data.min_cgpa == null ? null : Number(data.min_cgpa);
  return data.company_name?.trim() && data.company_name.length <= 150 &&
    data.rep_name?.trim() && data.rep_name.length <= 150 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || "") && data.email.length <= 150 &&
    data.interview_language?.trim() && data.interview_language.length <= 50 &&
    data.quota !== "" && Number.isInteger(quota) && quota >= 0 && quota <= 2147483647 &&
    (cgpa === null || (Number.isFinite(cgpa) && cgpa >= 0 && cgpa <= 4));
}

const AdminController = {
  getDashboard: async (req, res) => {
    const reports = await AdminModel.getReports();
    res.render("admin/dashboard", { reports });
  },

  getDepartments: async (req, res) => {
    const departments = await AdminModel.getAllDepartments();
    res.render("admin/departments", { departments, error: null, formData: {} });
  },

  postAddDepartment: async (req, res) => {
    const { name } = req.body;
    if (!name || !name.trim() || name.trim().length > 100) {
      const departments = await AdminModel.getAllDepartments();
      return res.render("admin/departments", {
        departments,
        error: "Department name is required.",
        formData: req.body,
      });
    }
    try {
      await AdminModel.addDepartment(name.trim());
      res.redirect("/admin/departments");
    } catch (err) {
      const departments = await AdminModel.getAllDepartments();
      res.render("admin/departments", {
        departments,
        error: "Department already exists or invalid input.",
        formData: req.body,
      });
    }
  },

  postUpdateDepartment: async (req, res) => {
    const { id } = req.params;
    const { name } = req.body;
    try {
      if (!name || !name.trim() || name.trim().length > 100) throw new Error("Invalid name");
      await AdminModel.updateDepartment(id, name.trim());
      res.redirect("/admin/departments");
    } catch (err) {
      const departments = await AdminModel.getAllDepartments();
      res.render("admin/departments", { departments, error: "Please enter a valid, unique name.", formData: { editId: id, editName: name } });
    }
  },

  postDeleteDepartment: async (req, res) => {
    await AdminModel.deleteDepartment(req.params.id);
    res.redirect("/admin/departments");
  },

  getSectors: async (req, res) => {
    const sectors = await AdminModel.getAllSectors();
    res.render("admin/sectors", { sectors, error: null, formData: {} });
  },

  postAddSector: async (req, res) => {
    const { name } = req.body;
    if (!name || !name.trim() || name.trim().length > 100) {
      const sectors = await AdminModel.getAllSectors();
      return res.render("admin/sectors", {
        sectors,
        error: "Sector name is required.",
        formData: req.body,
      });
    }
    try {
      await AdminModel.addSector(name.trim());
      res.redirect("/admin/sectors");
    } catch (err) {
      const sectors = await AdminModel.getAllSectors();
      res.render("admin/sectors", {
        sectors,
        error: "Sector already exists or invalid input.",
        formData: req.body,
      });
    }
  },

  postUpdateSector: async (req, res) => {
    const { id } = req.params;
    const { name } = req.body;
    try {
      if (!name || !name.trim() || name.trim().length > 100) throw new Error("Invalid name");
      await AdminModel.updateSector(id, name.trim());
      res.redirect("/admin/sectors");
    } catch (err) {
      const sectors = await AdminModel.getAllSectors();
      res.render("admin/sectors", { sectors, error: "Please enter a valid, unique name.", formData: { editId: id, editName: name } });
    }
  },

  postDeleteSector: async (req, res) => {
    await AdminModel.deleteSector(req.params.id);
    res.redirect("/admin/sectors");
  },

  getCompanies: async (req, res) => {
    const companies = await AdminModel.getAllCompanies();
    res.render("admin/companies", { companies, error: null, formData: {} });
  },

  postAddCompany: async (req, res) => {
    const { company_name, rep_name, email, password, interview_language, description, quota, min_cgpa } = req.body;
    if (!validCompany(req.body) || !password?.trim()) {
      const companies = await AdminModel.getAllCompanies();
      return res.render("admin/companies", {
        companies,
        error: "Please enter valid company details, quota, CGPA, and password.",
        formData: req.body,
      });
    }
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      await AdminModel.addCompany({
        company_name,
        rep_name,
        email,
        password: hashedPassword,
        interview_language,
        description,
        quota: parseInt(quota, 10) || 0,
        min_cgpa: min_cgpa ? parseFloat(min_cgpa) : null,
      });
      res.redirect("/admin/companies");
    } catch (err) {
      const companies = await AdminModel.getAllCompanies();
      res.render("admin/companies", {
        companies,
        error: "Could not add company. Email may already exist.",
        formData: req.body,
      });
    }
  },

  postUpdateCompany: async (req, res) => {
    const { id } = req.params;
    const { company_name, rep_name, email, interview_language, description, quota, min_cgpa } = req.body;
    try {
      if (!validCompany(req.body) || Number(quota) < await AdminModel.getMatchCount(id)) {
        throw new Error("Invalid company details or quota");
      }
      await AdminModel.updateCompany(id, {
        company_name,
        rep_name,
        email,
        interview_language,
        description,
        quota: parseInt(quota, 10) || 0,
        min_cgpa: min_cgpa ? parseFloat(min_cgpa) : null,
      });
      res.redirect("/admin/companies");
    } catch (err) {
      const companies = await AdminModel.getAllCompanies();
      res.render("admin/companies", {
        companies, error: "Check company details, unique email and existing match count.",
        formData: { editId: id, ...req.body },
      });
    }
  },

  postDeleteCompany: async (req, res) => {
    await AdminModel.deleteCompany(req.params.id);
    res.redirect("/admin/companies");
  },

  getStudents: async (req, res) => {
    const students = await AdminModel.getAllStudents();
    res.render("admin/students", { students, error: null, formData: {} });
  },

  downloadStudentCV: async (req, res) => {
    const student = await StudentModel.getStudentById(req.params.id);
    if (!student || !student.cv_path) {
      return res.status(404).send("CV not found.");
    }
    const filePath = path.join(__dirname, "..", student.cv_path);
    if (!fs.existsSync(filePath)) {
      return res.status(404).send("CV file not found.");
    }
    res.download(filePath);
  },

  postEvaluateStudent: async (req, res) => {
    const { id } = req.params;
    const score = req.body.evaluation_score?.trim() ? Number(req.body.evaluation_score) : NaN;
    if (!Number.isInteger(score) || score < 0 || score > 100) {
      const students = await AdminModel.getAllStudents();
      return res.render("admin/students", {
        students,
        error: "Evaluation score must be between 0 and 100.",
        formData: { id, score: req.body.evaluation_score },
      });
    }
    await AdminModel.updateStudentScore(id, score);
    res.redirect("/admin/students");
  },

  getMatching: async (req, res) => {
    const matches = await AdminModel.getAllMatches();
    const students = await AdminModel.getAllStudents();
    const companies = await AdminModel.getAllCompanies();
    res.render("admin/matching", { matches, students, companies, error: null, formData: {} });
  },

  postRunMatching: async (req, res) => {
    const { students, studentSectors, companies, companySectors, companyDepartments } = await AdminModel.getMatchingData();

    await AdminModel.clearUnfinalizedMatches();
    const finalizedMatches = await AdminModel.getAllMatches();

    const studentSectorMap = {};
    studentSectors.forEach((row) => {
      if (!studentSectorMap[row.student_id]) studentSectorMap[row.student_id] = [];
      studentSectorMap[row.student_id].push(row.sector_id);
    });

    for (const company of companies) {
      const compSectors = companySectors
        .filter((cs) => cs.company_id === company.id)
        .map((cs) => cs.sector_id);

      const compDepts = companyDepartments
        .filter((cd) => cd.company_id === company.id)
        .map((cd) => cd.department_id);

      const eligibleStudents = students.filter((student) => {
        const sSectors = studentSectorMap[student.id] || [];
        const hasSectorMatch = sSectors.some((secId) => compSectors.includes(secId));
        if (!hasSectorMatch) return false;

        if (company.min_cgpa !== null && (student.cgpa === null || Number(student.cgpa) < Number(company.min_cgpa))) {
          return false;
        }

        return true;
      });

      eligibleStudents.sort((a, b) => {
        const aPrefDept = compDepts.includes(a.department_id) ? 1 : 0;
        const bPrefDept = compDepts.includes(b.department_id) ? 1 : 0;
        if (bPrefDept !== aPrefDept) return bPrefDept - aPrefDept;

        const scoreDiff = (b.evaluation_score || 0) - (a.evaluation_score || 0);
        if (scoreDiff !== 0) return scoreDiff;

        const language = (company.interview_language || "").trim().toLowerCase();
        const aLangMatch = (a.interview_language || "").trim().toLowerCase() === language ? 1 : 0;
        const bLangMatch = (b.interview_language || "").trim().toLowerCase() === language ? 1 : 0;
        return bLangMatch - aLangMatch;
      });

      const assigned = finalizedMatches.filter(
        (match) => match.company_id === company.id && match.is_finalized
      );
      const assignedStudentIds = new Set(assigned.map((match) => match.student_id));
      const remainingQuota = Math.max(0, company.quota - assigned.length);
      const selected = eligibleStudents
        .filter((student) => !assignedStudentIds.has(student.id))
        .slice(0, remainingQuota);

      for (const student of selected) {
        await AdminModel.insertMatch(student.id, company.id);
      }
    }

    res.redirect("/admin/matching");
  },

 postAddManualMatch: async (req, res) => {
  const { student_id, company_id } = req.body;
  const added = student_id && company_id
    ? await AdminModel.insertMatch(student_id, company_id)
    : false;

  if (added) return res.redirect("/admin/matching");

  const matches = await AdminModel.getAllMatches();
  const students = await AdminModel.getAllStudents();
  const companies = await AdminModel.getAllCompanies();

  return res.render("admin/matching", {
    matches,
    students,
    companies,
    formData: req.body,
    error: "Match could not be added. Check the company quota, shared sectors, minimum CGPA, and existing matches.",
  });
},

  postDeleteMatch: async (req, res) => {
    await AdminModel.deleteMatch(req.params.id);
    res.redirect("/admin/matching");
  },

  postFinalizeMatches: async (req, res) => {
    await AdminModel.finalizeAllMatches();
    res.redirect("/admin/matching");
  },

  getReports: async (req, res) => {
    const reports = await AdminModel.getReports();
    res.render("admin/reports", { reports });
  },
};

module.exports = AdminController;