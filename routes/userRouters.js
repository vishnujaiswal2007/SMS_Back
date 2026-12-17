import express from 'express'
const router = express.Router()
import userController from '../controller/userController.js'
import checkUserAuth from '../Middleware/user_auth.js'
import multer from 'multer'


const upload = multer({ storage: multer.memoryStorage() });


//Authentication
router.use('/chngpas', checkUserAuth)
router.use('/getverify', checkUserAuth)
router.use('/getdetails', checkUserAuth)
router.use('/getdetailsNep', checkUserAuth)
router.use('/updateRecord', checkUserAuth)
router.use('/CbcsUgProfile', checkUserAuth)
router.use('/AdmissionNepUG', checkUserAuth)
router.use('/upLoadMarks',checkUserAuth)
router.use('/makeResult', checkUserAuth)
router.use('/modifyMarks', checkUserAuth)
router.use('/subjectModify', checkUserAuth)
router.use('/getProfile', checkUserAuth)
// router.use('/updateProfile', checkUserAuth)
router.use('/getAttendanceNep', checkUserAuth)
router.use('/getNepUnits', checkUserAuth)
router.use('/marksheetNEP', checkUserAuth)
router.use('/registeredStudentNep', checkUserAuth)
router.use(`/saveProfileAndDocumentsCBCS/:type`, checkUserAuth)
router.use('/updateProfileAndDocuments', checkUserAuth)




//Public Roters
router.post('/registration', userController.userRegistration)
router.post('/login', userController.login)
router.post('/UG_details', userController.getdetails)
router.post('/getsem', userController.getsem)
router.post('/attend', userController.attendance)
router.post('/resetpass', userController.resetpass)
router.post(`/reset/:id/:token`, userController.reset)
router.get(`/getcourse/:CR/:type`, userController.getcourse)
router.post('/desig',userController.getDesig)
router.get(`/getUnit`, userController.getUnit)
router.post(`/getPapers`, userController.getPapers)
router.post(`/getDiscipline`, userController.getDiscipline)
router.post(`/getDisciplineDetails`, userController.getDisciplineDetails)
router.post('/makeTranscript', userController.makeTranscript)
router.post('/getCbcsPgProfile/:type', userController.getCbscPgProfile)
router.get('/sticker', userController.getSticker)
router.post('/getAllDiscipline', userController.getAllDescipline)


//Private Routers
router.post('/chngpas', userController.changepassword)
router.post('/getverify', userController.getVerify)
router.post('/getdetails', userController.getdetails)
router.post('/getdetailsNep', userController.getdetailsNep)
router.post('/updateRecord', userController.updateRecord)
router.post('/CbcsUgProfile', upload.single("file"), userController.CbcsUgProfile)
router.post('/AdmissionNepUG', upload.single("file"), userController.AdmissionNepUG)
router.post('/upLoadMarks', upload.single("file"), userController.UploadMarks)
router.post('/makeResult', userController.MakeResult)
router.post('/modifyMarks', userController.ModifyNepMarks)
router.use('/subjectModify', userController.SubjectModify)
router.post('/getProfile', userController.getProfile)
// router.post('/updateProfile', upload.fields([{ name: 'Candidature', maxCount: 1 }]), userController.updateProfile)
// router.post('/updateProfile', upload.fields([

//     // Candidature Status Document
//     { name: 'Candidature', maxCount: 1 },

//     // Student Photo
//     { name: 'photo', maxCount: 1 },

//     // Photo Change Supporting Document
//     { name: 'PhotoSupportingDocument', maxCount: 1 }

//   ]),

//   userController.updateProfile

// );


router.post(
  "/updateProfileAndDocuments/:type",

  upload.fields([
    // =====================================================
    // NEW PHOTO
    // =====================================================

    {
      name: "photo",
      maxCount: 1,
    },

    // =====================================================
    // ALL FIELD-WISE SUPPORTING DOCUMENTS
    //
    // Name
    // FatherName
    // MotherName
    // Candidature
    // __PHOTO__
    // etc.
    // =====================================================

    {
      name: "supportingDocuments",
      maxCount: 50,
    },
  ]),

  userController.updateProfileAndDocuments,
);



router.post('/getAttendanceNep', userController.getAttendanceNep)
router.post('/getNepUnits', userController.getNEPUnits) 
router.post('/marksheetNEP', userController.getNepMarksheet)
router.post('/registeredStudentNep', upload.single("file"), userController.RegisteredStudentNEP)
router.post(`/saveProfileAndDocumentsCBCS/:type`, upload.array("documents"), userController.saveProfileAndDocumentsCBCS)
router.post('/reAdmission', upload.single("file"), userController.ReAdmission)



export default router