import type { LangCode } from './types';

export const COPY: Record<
  LangCode,
  {
    brand: string;
    navLibrary: string;
    navBookmarked: string;
    navCatalog: string;
    navOpenSource: string;
    uploadPdf: string;
    uploading: string;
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
    openSourceTitle: string;
    openSourceDesc: string;
    copySql: string;
    copiedSql: string;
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
  }
> = {
  en: {
    brand: 'OpenFolio',
    navLibrary: 'Library',
    navBookmarked: 'Bookmarked',
    navCatalog: 'Free Books',
    navOpenSource: 'Open Source',
    uploadPdf: 'Upload PDF',
    uploading: 'Uploading...',
    importUrl: 'URL',
    searchPlaceholder: 'Search books...',
    dropOverlay: 'Drop PDF or images to upload',
    allCategories: 'All',
    uploadedCategory: 'Uploaded',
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
    openSourceTitle: 'OpenFolio — Open Source',
    openSourceDesc: 'MIT-licensed open-source PDF reader built with React, Tailwind CSS, PDF.js, and Gemini AI.',
    copySql: 'Copy SQL',
    copiedSql: 'Copied',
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
    uploadedSectionTitle: 'My Uploaded Books & Documents',
    freeCatalogTitle: 'Free Library',
    emptyUploadedTitle: 'No uploaded PDFs or image documents yet.',
  },
  bn: {
    brand: 'OpenFolio',
    navLibrary: 'লাইব্রেরি',
    navBookmarked: 'বুকমার্ক',
    navCatalog: 'ফ্রি বই',
    navOpenSource: 'ওপেন সোর্স',
    uploadPdf: 'আপলোড পিডিএফ',
    uploading: 'আপলোড হচ্ছে...',
    importUrl: 'লিংক',
    searchPlaceholder: 'বই খুঁজুন...',
    dropOverlay: 'পিডিএফ বা ছবি এখানে ছাড়ুন',
    allCategories: 'সব',
    uploadedCategory: 'আপলোড',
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
    openSourceTitle: 'OpenFolio — ওপেন সোর্স',
    openSourceDesc: 'MIT লাইসেন্সযুক্ত ওপেন-সোর্স পিডিএফ রিডার — React, Tailwind CSS, PDF.js ও Gemini AI।',
    copySql: 'SQL কপি',
    copiedSql: 'কপি হয়েছে',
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
    uploadedSectionTitle: 'আপলোড করা বই ও ডকুমেন্ট',
    freeCatalogTitle: 'ফ্রি লাইব্রেরি',
    emptyUploadedTitle: 'এখনো কোনো পিডিএফ বা ছবির ডকুমেন্ট আপলোড করা হয়নি।',
  },
};
