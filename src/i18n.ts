import type { LangCode } from './types';

export const COPY: Record<
  LangCode,
  {
    brand: string;
    navLibrary: string;
    navBookmarked: string;
    navCatalog: string;
    navAuthor: string;
    navAdmin: string;
    navAccount: string;
    signInCta: string;
    uploadPdf: string;
    uploading: string;
    uploadModalTitle: string;
    finalizingPdf: string;
    cancelUpload: string;
    loadingPdfProgress: string;
    importUrl: string;
    searchPlaceholder: string;
    dropOverlay: string;
    allCategories: string;
    uploadedCategory: string;
    bookmarkedCategory: string;
    freeCategory: string;
    pagesLabel: string;
    bookmarksCount: string;
    bookmarkPdf: string;
    bookmarkedPdf: string;
    deletePdf: string;
    emptyLibraryTitle: string;
    emptyBookmarkedTitle: string;
    backToLibrary: string;
    pdfView: string;
    textMode: string;
    bookmarkPage: string;
    searchInPdf: string;
    noMatches: string;
    bookmarksTab: string;
    pagesTab: string;
    outlineTab: string;
    noBookmarksYet: string;
    noOutline: string;
    aiAssistant: string;
    analyzeWithAi: string;
    analyzing: string;
    reanalyze: string;
    keyTakeaways: string;
    suggestedBookmarks: string;
    saveAsBookmark: string;
    savedBadge: string;
    askPdfPlaceholder: string;
    sendQuestion: string;
    clearChat: string;
    save: string;
    cancel: string;
    bookmarkLabel: string;
    bookmarkNote: string;
    bookmarkColor: string;
    addBookmarkTitle: string;
    editBookmarkTitle: string;
    importUrlTitle: string;
    importUrlPlaceholder: string;
    importUrlButton: string;
    close: string;
    pageWord: string;
    fitWidth: string;
    highlightsTab: string;
    noHighlightsYet: string;
    addColor: string;
    highlightStyle: string;
    textColorStyle: string;
    areaColorTool: string;
    extractTextAi: string;
    extractingText: string;
    areaLabel: string;
    savedListBtn: string;
    bookmarkSelection: string;
    bookmarkedSelection: string;
    doubleClickToRename: string;
    copyText: string;
    copiedText: string;
    copyPage: string;
    copyFullPdf: string;
    imagesToBook: string;
    createBookTitle: string;
    bookNameLabel: string;
    bookNamePlaceholder: string;
    addImages: string;
    creatingBook: string;
    autoExtractOcr: string;
    pageOrderHint: string;
    createDocumentBtn: string;
    extractCopyFromImage: string;
    imageTextSheetTitle: string;
    noTextExtractedYet: string;
    readProgressLabel: string;
    confirmDelete: string;
    uploadedSectionTitle: string;
    freeCatalogTitle: string;
    emptyUploadedTitle: string;
    cameraToBook: string;
    openCamera: string;
    capturePhoto: string;
    switchCamera: string;
    closeCamera: string;
    deviceCameraFallback: string;
    cameraPermissionHint: string;
    capturedCountSuffix: string;
    // Roles, Auth & Profiles
    roleUserLabel: string;
    roleAuthorLabel: string;
    roleAdminLabel: string;
    signInTitle: string;
    createAccountTitle: string;
    claimAdminTitle: string;
    claimAdminSubtitle: string;
    adminLoginSubtitle: string;
    fullNameLabel: string;
    emailLabel: string;
    passwordLabel: string;
    passcodeLabel: string;
    authorBioLabel: string;
    signInTab: string;
    registerTab: string;
    signOut: string;
    signedInAs: string;
    polytechnicLabel: string;
    educationBoardLabel: string;
    institutionTypeLabel: string;
    searchInstitutionPlaceholder: string;
    useCustomInstitution: string;
    noInstitutionResults: string;
    semesterGroupToggle: string;
    allSemestersLabel: string;
    unspecifiedSemesterLabel: string;
    departmentLabel: string;
    semesterLabel: string;
    batchLabel: string;
    anyOption: string;
    // Visibility & Approval
    visibilityLabel: string;
    visibilityPublic: string;
    visibilityPrivate: string;
    visibilityPublicHint: string;
    visibilityPrivateHint: string;
    statusApproved: string;
    statusPending: string;
    statusRejected: string;
    authorPendingNotice: string;
    // Academic Free Books Suggestions
    suggestedBooksTitle: string;
    suggestedBooksSubtitle: string;
    academicFilterTitle: string;
    saveAcademicProfile: string;
    matchSameBatchSemester: string;
    matchSameSemester: string;
    matchSamePolytechnic: string;
    matchSameDepartment: string;
    matchSameBoard: string;
    // Upload Metadata Modal
    uploadBookDetailsTitle: string;
    startUploadBtn: string;
    categoryLabel: string;
    // Author Studio
    authorStudioTitle: string;
    authorStudioSubtitle: string;
    authorAddPdfBtn: string;
    authorAddCameraBtn: string;
    authorTotalBooks: string;
    authorApprovedBooks: string;
    authorPendingBooks: string;
    authorTotalReaders: string;
    authorTotalOpens: string;
    authorAvgProgress: string;
    authorBooksTableTitle: string;
    authorRecentReadersTitle: string;
    authorEmptyBooks: string;
    authorNoReadersYet: string;
    // Admin Panel
    adminPanelTitle: string;
    adminPanelSubtitle: string;
    adminMetricUsers: string;
    adminMetricAuthors: string;
    adminMetricPending: string;
    adminMetricReaders: string;
    adminMetricTotalBooks: string;
    adminMetricPublicUserBooks: string;
    adminTabApprovals: string;
    adminTabUsers: string;
    adminTabAuthors: string;
    adminTabAllBooks: string;
    adminApproveBtn: string;
    adminRejectBtn: string;
    adminRejectReasonPrompt: string;
    adminNoPendingBooks: string;
    adminInspectPdf: string;
    adminRecentStudyTitle: string;
    accountSettingsTitle: string;
    accountSavedNotice: string;
  }
> = {
  en: {
    brand: 'OpenFolio',
    navLibrary: 'Library',
    navBookmarked: 'Bookmarked',
    navCatalog: 'Free Books',
    navAuthor: 'Author Studio',
    navAdmin: 'Admin Panel',
    navAccount: 'Account',
    signInCta: 'Sign In',
    uploadPdf: 'Upload PDF',
    uploading: 'Uploading...',
    uploadModalTitle: 'Uploading PDF',
    finalizingPdf: 'Processing PDF...',
    cancelUpload: 'Cancel upload',
    loadingPdfProgress: 'Loading PDF...',
    importUrl: 'URL',
    searchPlaceholder: 'Search books, board, university, school, semester...',
    dropOverlay: 'Drop PDF or images to upload',
    allCategories: 'All',
    uploadedCategory: 'My & Public Uploads',
    bookmarkedCategory: 'Bookmarked',
    freeCategory: 'Free Books',
    pagesLabel: 'p.',
    bookmarksCount: 'bookmarks',
    bookmarkPdf: 'Bookmark',
    bookmarkedPdf: 'Bookmarked',
    deletePdf: 'Delete',
    emptyLibraryTitle: 'No PDFs found',
    emptyBookmarkedTitle: 'No bookmarked PDFs yet',
    backToLibrary: 'Library',
    pdfView: 'PDF',
    textMode: 'Text',
    bookmarkPage: 'Bookmark',
    searchInPdf: 'Find...',
    noMatches: '0',
    bookmarksTab: 'Bookmarks',
    pagesTab: 'Pages',
    outlineTab: 'Contents',
    noBookmarksYet: 'No bookmarks on this book yet.',
    noOutline: 'No table of contents.',
    aiAssistant: 'AI',
    analyzeWithAi: 'Summarize PDF',
    analyzing: 'Reading...',
    reanalyze: 'Refresh',
    keyTakeaways: 'Key Points',
    suggestedBookmarks: 'Suggested Bookmarks',
    saveAsBookmark: 'Save',
    savedBadge: 'Saved',
    askPdfPlaceholder: 'Ask about this PDF...',
    sendQuestion: 'Ask',
    clearChat: 'Clear',
    save: 'Save',
    cancel: 'Cancel',
    bookmarkLabel: 'Title',
    bookmarkNote: 'Note',
    bookmarkColor: 'Tag',
    addBookmarkTitle: 'Bookmark Page',
    editBookmarkTitle: 'Edit Bookmark',
    importUrlTitle: 'Import PDF URL',
    importUrlPlaceholder: 'https://example.org/book.pdf',
    importUrlButton: 'Import',
    close: 'Close',
    pageWord: 'Page',
    fitWidth: 'Fit',
    highlightsTab: 'Highlights',
    noHighlightsYet: 'Select or double-tap any line to color.',
    addColor: 'Add color',
    highlightStyle: 'Highlight',
    textColorStyle: 'Text Color',
    areaColorTool: 'Area',
    extractTextAi: 'Extract text with AI',
    extractingText: 'Reading page...',
    areaLabel: 'Marked area',
    savedListBtn: 'Saved',
    bookmarkSelection: 'Bookmark',
    bookmarkedSelection: 'Bookmarked',
    doubleClickToRename: 'Double-click to rename',
    copyText: 'Copy',
    copiedText: 'Copied',
    copyPage: 'Copy this page',
    copyFullPdf: 'Copy full PDF',
    imagesToBook: 'Images → Book',
    createBookTitle: 'Create Book from Images',
    bookNameLabel: 'Book Name',
    bookNamePlaceholder: 'Enter book name...',
    addImages: 'Add Images',
    creatingBook: 'Building document...',
    autoExtractOcr: 'Extract copyable text from images (AI)',
    pageOrderHint: 'Each image becomes a page in order.',
    createDocumentBtn: 'Create Document',
    extractCopyFromImage: 'Copy Image Text',
    imageTextSheetTitle: 'Extracted Page Text',
    noTextExtractedYet: 'No readable text found on this page yet.',
    readProgressLabel: 'Read',
    confirmDelete: 'Confirm?',
    uploadedSectionTitle: 'Uploaded & Shared Books',
    freeCatalogTitle: 'Free Library',
    emptyUploadedTitle: 'No uploaded PDFs or image documents yet.',
    cameraToBook: 'Camera',
    openCamera: 'Open Camera',
    capturePhoto: 'Capture Page',
    switchCamera: 'Switch',
    closeCamera: 'Done',
    deviceCameraFallback: 'Device Camera',
    cameraPermissionHint: 'Allow camera access to snap pages one by one, or use Device Camera / Add Images below.',
    capturedCountSuffix: 'pages captured',
    roleUserLabel: 'Student / User',
    roleAuthorLabel: 'Author',
    roleAdminLabel: 'Admin',
    signInTitle: 'Sign In to OpenFolio',
    createAccountTitle: 'Create Account',
    claimAdminTitle: 'First-Time Admin Setup',
    claimAdminSubtitle: 'No administrator passcode is configured yet. Create the primary Admin credentials to manage approvals and analytics.',
    adminLoginSubtitle: 'Sign in with your administrator passcode to approve author books and inspect reading metrics.',
    fullNameLabel: 'Full Name',
    emailLabel: 'Email Address',
    passwordLabel: 'Password',
    passcodeLabel: 'Admin Passcode',
    authorBioLabel: 'Author Bio / Subject Focus',
    signInTab: 'Sign In',
    registerTab: 'Create Account',
    signOut: 'Sign Out',
    signedInAs: 'Signed in as',
    polytechnicLabel: 'Institution (School / College / University / Polytechnic)',
    educationBoardLabel: 'Education Board / Authority',
    institutionTypeLabel: 'Institution Type',
    searchInstitutionPlaceholder: 'Search school, college, university, polytechnic...',
    useCustomInstitution: 'Use custom name',
    noInstitutionResults: 'No prelisted match — type any institution name to use it.',
    semesterGroupToggle: 'Divide by Semester / Class',
    allSemestersLabel: 'All Semesters',
    unspecifiedSemesterLabel: 'General / Unspecified Semester',
    departmentLabel: 'Department / Group',
    semesterLabel: 'Semester / Class',
    batchLabel: 'Batch / Session',
    anyOption: 'Any / Select',
    visibilityLabel: 'Book Visibility',
    visibilityPublic: 'Public (Shared automatically in Free Books)',
    visibilityPrivate: 'Private (Only visible to me)',
    visibilityPublicHint: 'Public user books appear immediately for classmates and matching semesters.',
    visibilityPrivateHint: 'Private books stay strictly inside your personal library.',
    statusApproved: 'Approved',
    statusPending: 'Pending Admin Approval',
    statusRejected: 'Rejected',
    authorPendingNotice: 'Author books are submitted for Admin approval before appearing in Free Books.',
    suggestedBooksTitle: 'Suggested for Your Semester & Batch',
    suggestedBooksSubtitle: 'Shared class PDFs and approved books matching your board, institution, semester & batch — no need to scan twice.',
    academicFilterTitle: 'Bangladesh Education Board, Institution & Semester Filter',
    saveAcademicProfile: 'Save to Profile',
    matchSameBatchSemester: 'Same Semester & Batch',
    matchSameSemester: 'Same Semester',
    matchSamePolytechnic: 'Same Institution',
    matchSameDepartment: 'Same Department',
    matchSameBoard: 'Same Board',
    uploadBookDetailsTitle: 'Book Sharing & Academic Details',
    startUploadBtn: 'Upload Now',
    categoryLabel: 'Subject / Category',
    authorStudioTitle: 'Author Studio',
    authorStudioSubtitle: 'Publish books for admin review, manage editions, and inspect real reader engagement.',
    authorAddPdfBtn: 'Publish PDF Book',
    authorAddCameraBtn: 'Scan Pages with Camera',
    authorTotalBooks: 'Published Books',
    authorApprovedBooks: 'Approved',
    authorPendingBooks: 'Pending Review',
    authorTotalReaders: 'Unique Readers',
    authorTotalOpens: 'Total Opens',
    authorAvgProgress: 'Avg. Completion',
    authorBooksTableTitle: 'Your Books & Performance',
    authorRecentReadersTitle: 'Recent Reader Activity',
    authorEmptyBooks: 'You have not published any books yet. Upload a PDF or capture pages with the camera.',
    authorNoReadersYet: 'Readers will appear here as soon as students open your approved books.',
    adminPanelTitle: 'Admin Panel',
    adminPanelSubtitle: 'Approve author submissions, monitor student reading progress, and oversee the shared academic library.',
    adminMetricUsers: 'Students / Users',
    adminMetricAuthors: 'Authors',
    adminMetricPending: 'Pending Approvals',
    adminMetricReaders: 'Active Readers',
    adminMetricTotalBooks: 'Total Books',
    adminMetricPublicUserBooks: 'Public Shared PDFs',
    adminTabApprovals: 'Pending Approvals',
    adminTabUsers: 'Users & Study',
    adminTabAuthors: 'Authors',
    adminTabAllBooks: 'All Books',
    adminApproveBtn: 'Approve',
    adminRejectBtn: 'Reject',
    adminRejectReasonPrompt: 'Optional rejection note for author...',
    adminNoPendingBooks: 'All author submissions have been reviewed.',
    adminInspectPdf: 'Read / Inspect',
    adminRecentStudyTitle: 'Live Reading Activity',
    accountSettingsTitle: 'Account & Academic Profile',
    accountSavedNotice: 'Profile saved.',
  },
  bn: {
    brand: 'OpenFolio',
    navLibrary: 'লাইব্রেরি',
    navBookmarked: 'বুকমার্ক',
    navCatalog: 'ফ্রি বই',
    navAuthor: 'অথর স্টুডিও',
    navAdmin: 'অ্যাডমিন প্যানেল',
    navAccount: 'অ্যাকাউন্ট',
    signInCta: 'লগইন',
    uploadPdf: 'আপলোড পিডিএফ',
    uploading: 'আপলোড হচ্ছে...',
    uploadModalTitle: 'পিডিএফ আপলোড হচ্ছে',
    finalizingPdf: 'পিডিএফ প্রস্তুত হচ্ছে...',
    cancelUpload: 'আপলোড বাতিল',
    loadingPdfProgress: 'পিডিএফ লোড হচ্ছে...',
    importUrl: 'লিংক',
    searchPlaceholder: 'বই, শিক্ষা বোর্ড, স্কুল, ভার্সিটি বা সেমিস্টার খুঁজুন...',
    dropOverlay: 'পিডিএফ বা ছবি এখানে ছাড়ুন',
    allCategories: 'সব',
    uploadedCategory: 'আপলোড ও শেয়ার্ড',
    bookmarkedCategory: 'বুকমার্ক',
    freeCategory: 'ফ্রি বই',
    pagesLabel: 'পৃষ্ঠা',
    bookmarksCount: 'বুকমার্ক',
    bookmarkPdf: 'বুকমার্ক',
    bookmarkedPdf: 'বুকমার্কড',
    deletePdf: 'মুছুন',
    emptyLibraryTitle: 'কোনো পিডিএফ পাওয়া যায়নি',
    emptyBookmarkedTitle: 'কোনো বুকমার্ক করা বই নেই',
    backToLibrary: 'লাইব্রেরি',
    pdfView: 'পিডিএফ',
    textMode: 'টেক্সট',
    bookmarkPage: 'বুকমার্ক',
    searchInPdf: 'খুঁজুন...',
    noMatches: '০',
    bookmarksTab: 'বুকমার্ক',
    pagesTab: 'পৃষ্ঠা',
    outlineTab: 'সূচি',
    noBookmarksYet: 'এই বইয়ে কোনো বুকমার্ক নেই।',
    noOutline: 'সূচিপত্র নেই।',
    aiAssistant: 'এআই',
    analyzeWithAi: 'সারসংক্ষেপ করুন',
    analyzing: 'পড়ছে...',
    reanalyze: 'রিফ্রেশ',
    keyTakeaways: 'মূল পয়েন্ট',
    suggestedBookmarks: 'প্রস্তাবিত বুকমার্ক',
    saveAsBookmark: 'সেভ',
    savedBadge: 'সেভড',
    askPdfPlaceholder: 'এই বই নিয়ে প্রশ্ন করুন...',
    sendQuestion: 'জিজ্ঞাসা',
    clearChat: 'মুছুন',
    save: 'সেভ',
    cancel: 'বাতিল',
    bookmarkLabel: 'নাম',
    bookmarkNote: 'নোট',
    bookmarkColor: 'রঙ',
    addBookmarkTitle: 'পৃষ্ঠা বুকমার্ক',
    editBookmarkTitle: 'বুকমার্ক এডিট',
    importUrlTitle: 'লিংক থেকে পিডিএফ',
    importUrlPlaceholder: 'https://example.org/book.pdf',
    importUrlButton: 'ইমপোর্ট',
    close: 'বন্ধ',
    pageWord: 'পৃষ্ঠা',
    fitWidth: 'ফিট',
    highlightsTab: 'কালার',
    noHighlightsYet: 'যেকোনো লেখা সিলেক্ট বা ডাবল-ক্লিক করলে কালার হয়ে যাবে।',
    addColor: 'নতুন কালার',
    highlightStyle: 'হাইলাইট',
    textColorStyle: 'লেখার রঙ',
    areaColorTool: 'এরিয়া',
    extractTextAi: 'এআই দিয়ে টেক্সট বের করুন',
    extractingText: 'পৃষ্ঠা পড়ছে...',
    areaLabel: 'মার্ক করা অংশ',
    savedListBtn: 'তালিকা',
    bookmarkSelection: 'বুকমার্ক',
    bookmarkedSelection: 'বুকমার্কড',
    doubleClickToRename: 'নাম এডিট করতে ডাবল-ক্লিক করুন',
    copyText: 'কপি',
    copiedText: 'কপি হয়েছে',
    copyPage: 'এই পৃষ্ঠা কপি',
    copyFullPdf: 'পুরো পিডিএফ কপি',
    imagesToBook: 'ছবি → বই',
    createBookTitle: 'ছবি থেকে বই তৈরি করুন',
    bookNameLabel: 'বইয়ের নাম',
    bookNamePlaceholder: 'বইয়ের নাম লিখুন...',
    addImages: 'ছবি যোগ করুন',
    creatingBook: 'ডকুমেন্ট তৈরি হচ্ছে...',
    autoExtractOcr: 'ছবি থেকে কপিযোগ্য টেক্সট বের করুন (AI)',
    pageOrderHint: 'প্রতিটি ছবি ক্রমানুসারে এক একটি পৃষ্ঠা হবে।',
    createDocumentBtn: 'ডকুমেন্ট তৈরি করুন',
    extractCopyFromImage: 'ছবি থেকে টেক্সট কপি',
    imageTextSheetTitle: 'ছবি থেকে পাওয়া টেক্সট',
    noTextExtractedYet: 'এই পৃষ্ঠায় এখনো কোনো টেক্সট পাওয়া যায়নি।',
    readProgressLabel: 'পড়া হয়েছে',
    confirmDelete: 'মুছবেন?',
    uploadedSectionTitle: 'আপলোড ও শেয়ার করা বই',
    freeCatalogTitle: 'ফ্রি লাইব্রেরি',
    emptyUploadedTitle: 'এখনো কোনো পিডিএফ বা ছবির ডকুমেন্ট আপলোড করা হয়নি।',
    cameraToBook: 'ক্যামেরা',
    openCamera: 'ক্যামেরা খুলুন',
    capturePhoto: 'ছবি তুলুন',
    switchCamera: 'ক্যামেরা বদল',
    closeCamera: 'সম্পন্ন',
    deviceCameraFallback: 'ফোনের ক্যামেরা',
    cameraPermissionHint: 'একের পর এক পৃষ্ঠার ছবি তুলতে ক্যামেরার অনুমতি দিন, অথবা নিচের ফোনের ক্যামেরা / ছবি যোগ করুন ব্যবহার করুন।',
    capturedCountSuffix: 'টি পৃষ্ঠা তোলা হয়েছে',
    roleUserLabel: 'শিক্ষার্থী / ইউজার',
    roleAuthorLabel: 'লেখক (অথর)',
    roleAdminLabel: 'অ্যাডমিন',
    signInTitle: 'OpenFolio-তে লগইন করুন',
    createAccountTitle: 'নতুন অ্যাকাউন্ট খুলুন',
    claimAdminTitle: 'প্রথমবার অ্যাডমিন সেটআপ',
    claimAdminSubtitle: 'এখনো কোনো অ্যাডমিন পাসকোড সেট করা হয়নি। সিস্টেম পরিচালনার জন্য অ্যাডমিন অ্যাকাউন্ট তৈরি করুন।',
    adminLoginSubtitle: 'অথরদের বই অ্যাপ্রুভ এবং পাঠকদের কার্যক্রম দেখতে অ্যাডমিন পাসকোড দিয়ে লগইন করুন।',
    fullNameLabel: 'পুরো নাম',
    emailLabel: 'ইমেইল ঠিকানা',
    passwordLabel: 'পাসওয়ার্ড',
    passcodeLabel: 'অ্যাডমিন পাসকোড',
    authorBioLabel: 'লেখকের পরিচিতি / বিষয়',
    signInTab: 'লগইন',
    registerTab: 'রেজিস্ট্রেশন',
    signOut: 'লগআউট',
    signedInAs: 'লগইনকৃত অ্যাকাউন্ট',
    polytechnicLabel: 'শিক্ষা প্রতিষ্ঠান (স্কুল / কলেজ / ভার্সিটি / পলিটেকনিক)',
    educationBoardLabel: 'শিক্ষা বোর্ড / কর্তৃপক্ষ',
    institutionTypeLabel: 'প্রতিষ্ঠানের ধরন',
    searchInstitutionPlaceholder: 'স্কুল, কলেজ, পাবলিক/প্রাইভেট ভার্সিটি খুঁজুন...',
    useCustomInstitution: 'নিজের প্রতিষ্ঠানের নাম ব্যবহার করুন',
    noInstitutionResults: 'তালিকায় না পেলে আপনার প্রতিষ্ঠানের নাম টাইপ করে নির্বাচন করুন।',
    semesterGroupToggle: 'সেমিস্টার ওয়াইজ ভাগ করে দেখুন',
    allSemestersLabel: 'সব সেমিস্টার / শ্রেণি',
    unspecifiedSemesterLabel: 'সাধারণ / নির্ধারিত সেমিস্টার নেই',
    departmentLabel: 'ডিপার্টমেন্ট / বিভাগ',
    semesterLabel: 'সেমিস্টার / শ্রেণি',
    batchLabel: 'ব্যাচ / সেশন',
    anyOption: 'সব / নির্বাচন করুন',
    visibilityLabel: 'প্রাইভেসি সেটিংস',
    visibilityPublic: 'পাবলিক (সবাই ফ্রি বইয়ে দেখতে পাবে)',
    visibilityPrivate: 'প্রাইভেট (শুধু আমি দেখতে পাবো)',
    visibilityPublicHint: 'পাবলিক করলে অটোমেটিকলি সবার জন্য উন্মুক্ত হবে এবং একই ব্যাচ ও সেমিস্টারের শিক্ষার্থীরা সাজেশনে পাবে।',
    visibilityPrivateHint: 'প্রাইভেট বই শুধু আপনার নিজের লাইব্রেরিতেই সুরক্ষিত থাকবে।',
    statusApproved: 'অ্যাপ্রুভড',
    statusPending: 'অ্যাডমিন অ্যাপ্রুভালের অপেক্ষায়',
    statusRejected: 'বাতিলকৃত',
    authorPendingNotice: 'লেখকের প্রকাশিত বই অ্যাডমিন অ্যাপ্রুভ করার পর ফ্রি বই সেকশনে সবার জন্য উন্মুক্ত হবে।',
    suggestedBooksTitle: 'আপনার সেমিস্টার ও ব্যাচের জন্য প্রস্তাবিত বই',
    suggestedBooksSubtitle: 'একই বোর্ড, প্রতিষ্ঠান, সেমিস্টার ও ব্যাচের শিক্ষার্থী বা অথরদের তৈরি করা পাবলিক পিডিএফ বই—আবার নতুন করে স্ক্যান করার প্রয়োজন নেই।',
    academicFilterTitle: 'বাংলাদেশের শিক্ষা বোর্ড, প্রতিষ্ঠান ও সেমিস্টার ফিল্টার',
    saveAcademicProfile: 'প্রোফাইলে সেভ করুন',
    matchSameBatchSemester: 'একই সেমিস্টার ও ব্যাচ',
    matchSameSemester: 'একই সেমিস্টার',
    matchSamePolytechnic: 'একই প্রতিষ্ঠান',
    matchSameDepartment: 'একই ডিপার্টমেন্ট / বিভাগ',
    matchSameBoard: 'একই শিক্ষা বোর্ড',
    uploadBookDetailsTitle: 'বই শেয়ার ও শিক্ষাগত তথ্য',
    startUploadBtn: 'আপলোড শুরু করুন',
    categoryLabel: 'বিষয় / ক্যাটাগরি',
    authorStudioTitle: 'অথর স্টুডিও',
    authorStudioSubtitle: 'নতুন বই প্রকাশ করুন, বই পরিচালনা করুন এবং কতজন পাঠক পড়ছে তার সম্পূর্ণ পরিসংখ্যান দেখুন।',
    authorAddPdfBtn: 'নতুন পিডিএফ বই যোগ করুন',
    authorAddCameraBtn: 'ক্যামেরা দিয়ে বই বানান',
    authorTotalBooks: 'মোট বই',
    authorApprovedBooks: 'অ্যাপ্রুভড বই',
    authorPendingBooks: 'অপেক্ষমাণ',
    authorTotalReaders: 'মোট পাঠক',
    authorTotalOpens: 'মোট পড়া হয়েছে',
    authorAvgProgress: 'গড় পাঠ অগ্রগতি',
    authorBooksTableTitle: 'আপনার বই ও পাঠক পরিসংখ্যান',
    authorRecentReadersTitle: 'সাম্প্রতিক পাঠকদের তালিকা',
    authorEmptyBooks: 'এখনো কোনো বই প্রকাশ করেননি। পিডিএফ আপলোড বা ক্যামেরা দিয়ে বই যোগ করুন।',
    authorNoReadersYet: 'অ্যাপ্রুভড বই শিক্ষার্থীরা পড়া শুরু করলে এখানে পাঠকদের তালিকা দেখা যাবে।',
    adminPanelTitle: 'অ্যাডমিন প্যানেল',
    adminPanelSubtitle: 'লেখকদের বই অ্যাপ্রুভ করুন, কতজন ইউজার পড়ছে তা পর্যবেক্ষণ করুন এবং পুরো প্ল্যাটফর্ম পরিচালনা করুন।',
    adminMetricUsers: 'মোট শিক্ষার্থী / ইউজার',
    adminMetricAuthors: 'মোট লেখক',
    adminMetricPending: 'অ্যাপ্রুভাল বাকি',
    adminMetricReaders: 'সক্রিয় পাঠক',
    adminMetricTotalBooks: 'মোট বই',
    adminMetricPublicUserBooks: 'পাবলিক শেয়ার্ড পিডিএফ',
    adminTabApprovals: 'অ্যাপ্রুভাল তালিকা',
    adminTabUsers: 'ইউজার ও পড়াশোনা',
    adminTabAuthors: 'লেখক তালিকা',
    adminTabAllBooks: 'সব বই',
    adminApproveBtn: 'অ্যাপ্রুভ করুন',
    adminRejectBtn: 'বাতিল করুন',
    adminRejectReasonPrompt: 'বাতিলের কারণ (ঐচ্ছিক)...',
    adminNoPendingBooks: 'কোনো বই অ্যাপ্রুভালের জন্য অপেক্ষমাণ নেই।',
    adminInspectPdf: 'পিডিএফ দেখুন',
    adminRecentStudyTitle: 'সাম্প্রতিক পড়াশোনার কার্যক্রম',
    accountSettingsTitle: 'অ্যাকাউন্ট ও শিক্ষাগত প্রোফাইল',
    accountSavedNotice: 'প্রোফাইল আপডেট হয়েছে।',
  },
};
