/*
 * Live values for StudioFlow screens: clocks, Hebrew date, weekly portion,
 * prayer times and daily study. Everything is computed on the device, so a
 * screen keeps working without internet. Copied as-is into exported files.
 *
 * Study tables: @hebcal/learning, BSD-2-Clause (see THIRD-PARTY.txt).
 */
const StudioLive = (() => {
  const RAMBAM = [["מסירת תורה שבעל פה",3],["מצוות עשה",3],["מצוות לא תעשה",3],["תוכן החיבור",3],["הלכות יסודי התורה",10],["הלכות דעות",7],["הלכות תלמוד תורה",7],["הלכות עבודה זרה וחוקות הגויים",12],["הלכות תשובה",10],["הלכות קריאת שמע",4],["הלכות תפילה וברכת כהנים",15],["הלכות תפילין ומזוזה וספר תורה",10],["הלכות ציצית",3],["הלכות ברכות",11],["הלכות מילה",3],["סדר התפילה",4],["הלכות שבת",30],["עירובין",8],["הלכות שביתת עשור",3],["הלכות שביתת יום טוב",8],["הלכות חמץ ומצה",9],["הלכות שופר וסוכה ולולב",8],["הלכות שקלים",4],["הלכות קידוש החודש",19],["הלכות תעניות",5],["הלכות מגילה וחנוכה",4],["הלכות אישות",25],["הלכות גירושין",13],["הלכות יבום וחליצה",8],["הלכות נערה בתולה",3],["הלכות סוטה",4],["הלכות איסורי ביאה",22],["הלכות מאכלות אסורות",17],["הלכות שחיטה",14],["הלכות שבועות",12],["הלכות נדרים",13],["הלכות נזירות",10],["הלכות ערכים וחרמין",8],["הלכות כלאים",10],["הלכות מתנות עניים",10],["הלכות תרומות",15],["הלכות מעשרות",14],["הלכות מעשר שני ונטע רבעי",11],["הלכות ביכורים ושאר מתנות כהונה שבגבולין",12],["הלכות שמיטה ויובל",13],["הלכות בית הבחירה",8],["הלכות כלי המקדש והעובדין בו",10],["הלכות ביאת מקדש",9],["הלכות איסורי המזבח",7],["הלכות מעשה הקרבנות",19],["הלכות תמידים ומוספין",10],["הלכות פסולי המוקדשין",19],["הלכות עבודת יום הכפורים",5],["הלכות מעילה",8],["הלכות קרבן פסח",10],["הלכות חגיגה",3],["הלכות בכורות",8],["הלכות שגגות",15],["הלכות מחוסרי כפרה",5],["הלכות תמורה",4],["הלכות טומאת מת",25],["הלכות פרה אדומה",15],["הלכות טומאת צרעת",16],["הלכות מטמאי משכב ומושב",13],["הלכות שאר אבות הטומאות",20],["הלכות טומאת אוכלים",16],["הלכות כלים",28],["הלכות מקואות",11],["הלכות נזקי ממון",14],["הלכות גניבה",9],["הלכות גזילה ואבידה",18],["הלכות חובל ומזיק",8],["הלכות רוצח ושמירת נפש",13],["הלכות מכירה",30],["הלכות זכייה ומתנה",12],["הלכות שכנים",14],["הלכות שלוחין ושותפין",10],["הלכות עבדים",9],["הלכות שכירות",13],["הלכות שאלה ופיקדון",8],["הלכות מלווה ולווה",27],["הלכות טוען ונטען",16],["הלכות נחלות",11],["הלכות סנהדרין והעונשין המסורין להם",26],["הלכות עדות",22],["הלכות ממרים",7],["הלכות אבל",14],["הלכות מלכים ומלחמות",12]], MITZVOT = ["Maimonides’ Introduction to Sefer Hamitzvot","Principle 1-3","Principle 4-9","Principle 10-14","P1, N1, P2","P3, P4, P9","N63, N65, P172","N64, P8, P6, P206","P207, N302, P205, N303","N256, N301, N304, N305","P11","P209","N10, N47, N60, N6, N5, N2, N3, N4, N15, P186, N23, N24","N16, N17, N18, N19, N20, N21, N26, N28, N27, N29, N14, N8, N9, N7","N11, N12, N13, P185, N25, N22, N48, N50, N51, N30, N33, N31, N32","N35, N38, N36, N37, N34, N43, N44, N40, N39, N41, N45, N171","P73","P73","P73","P73, P10","P10, P5","P5","P5","P5","P5","P26, P12","P13","P15, P18","P17","P14","P19","P19","P19","P19, P215","P215, Nusach HaTefila","Nusach HaTefila, Order of Prayer","Nusach HaTefila, Order of Prayer, P154","P154","N320","N320","N322","N322","N321","N321","P155","P155","P155","N320","N321","P165, N329, P164, N196","P159, N323, P160, N324","P162, N325, P163, N326","P166, N327, P167, N328, N199","P156, N197, N198","N200, N201, P158","P157, Text of the Haggadah, P170","P168","P169","P171","P171, P153","P153","P153","P153","P153","P153","P153, P59","P59","P59, Laws of Megillah and Chanukah Chapters 1-2","Laws of Megillah and Chanukah Chapters 3-4, P213","P213","N355","N355","N355","N262","N262","P212","P212","P222","P222","N356","N356","N356, P216","P217","N357","P220, P218, N358, P219, N359","P223, N104","N105, N330, N331, N332, N333, N334","N336, N335, N337, N338, N339","N340, N341, N342, N343, N344, N345","N348, N349, N350, N351","N352, N347, N346","N52, N53, N55, N54, N354, N360, N361","N161, N162, P38, N160, N158, N159","N353, P149","P150, P151, P152, N172, N174","N173, N175, N176, N177, N178","N179, N180, N188","N181, N182, N184, N185, N183","N187, N186, N189, N190, N191, N192","N193, N153, N194, P146","N101","P147","N306","P148","N61","N62","N248, N249","P7","P94","P94","N157","P95","P95, P92, N209","N202, N203, N204","N205, N206, N208, N207","P93, P114","P115, P116, P117","P145, N110","N111, N215","N216","N217, N218","N42, P120, N210","P121, N211, P123, N212","P124, N213, P122, N214","P130, P195, N232","P126, P129","N154","N133, N134","N135, N136","N137","P127","P127","P127","P127","P127, P128, N152","N150, N151","N141, N142, N143","P119","P131, P125","N149, P132","P133, P143, P144","P80, P81","P82, P135, N220, N221, N222","N223, P134, P141, N230, N231","P140, P136, P137, N224, N225, N226","P138, N227, P139","N169, N170, P183, N228, P20","N79, N80","P21","P22, N67, P35, N83, N84","N85, N82, P34, N86","P23, N72, P32, P36","P33, N88, N87, N73, N163, N164","N68, N165, P31, N77, N78","N75, N76, P24, N69, N70, N71","N74, P61, N91, N92, N93","N94, N95, N96, N97, P86","P60, N100, N98, P62, N99","P63, N146, P64","N139, N112, P65","P89, N145, N148","P66, N147, P67, N102, N103, N138","N124, P88, P83, N155","P84, P85, N90","N89, P39, P29, N81, P30","P28, P25, P40, P41, P27, P42","P43, P44, P45, P46, P47, P48, P50, P51","P161, N140","N132","N120","N131","N130, N129","P91","P90","P49","P49, P118","N113","N114","N114, P55, N115, N116","P57, P56, P58","N125, N123, N128, N126, N127, N121, N122","N117, N119, N118, P53, P52","P54, N156, N229, P16, P79","N144, N108","P78","N109, P69","P70","P70","P71","P72","P68, P75, P76","P74, P77","N106, P87","N107, P107","P107","P107","P107","P107","P107","P107","P107","P107, P113","P113","P113","P108","P108","P108, P101","N308, N307","P112","P110","P111","P102, P103","P99","P100","P106","P104","P104, P96","P96","P97","P97","P105","P105","P105","P98","P98","P98","P98","P98","P98","P107","P108","P101","P99","P100","P106","P104","P96","P109","P109","P109","P109","P109, P237","P240","P238","P241","P241","N244, P239","P208, N271, N272","N246, N243","N245","N247","N265","N266","P194","N269, P204","P236","P236","P236, N289, N296","P225, N295, N292","P247, N293, N297, P182","P181, N309, N298, P184","N299, P202, P203, N270","P245","P245","N250","N250","N251","N251","N253","N253","N252","N252","P245","P245","P245","P245","P236","P236","P236","P236","P245","P245","P245","P245","P232, N258, N259, N257, N260","P196, N233, P234, P233, N261","P235, N254, N255","P243","P200, N238","P201","N267, N268","N219, P244","P244","P242","P197, N234","P142","N239","P199, N240","N241, N242","N235","N236","N237","P198","P246","P246","P246","P246","P246","P246, P248","P248","P248","P248","P176, N284, P175","N282, N283, P229, P228","P226, P227, P230, P231, N66","N310, P224, N300","N294, N290","N279, N277, N275, N278, N273","N280, P177, N276, N274","N315, N281, N316","N317, P178","P179","N291","N288","N286","N287","N285","P180","P174, N312, N313, N314","N318, N319, P210, P211","N195, P37","N168","N167","N166","N166","P173, N362, N364, N363, N365","P187, N49, P188, P189, N59","N46, P190, N56, N57, P192, P193","P191, P214, N311, N58, P221, N263, N264"], TANYA = {"regular":{"Tishri":["IK 19:4","IK 19:11","IK 19:16","IK 20:1","IK 20:5","IK 20:7","IK 20:8","IK 20:13","IK 20:17","IK 20:20","IK 20:25","IK 20:34","IK 21:1","IK 21:5","IK 22:1","IK 22:5","IK 22:10","IK 22:13","IK 22:17","IK 23:1","IK 23:4","IK 23:8","IK 23:10","IK 24:1","IK 25:1","IK 25:6","IK 25:11","IK 25:17","IK 25:23","IK 25:26"],"Heshvan":["IK 25:27","IK 25:30","IK 25:36","IK 26:1","IK 26:11","IK 26:15","IK 26:20","IK 26:22","IK 26:25","IK 26:26","IK 26:30","IK 27:2","IK 27:6","IK 27:8","IK 27:13","IK 27:17","IK 28:1","IK 28:6","IK 29:1","IK 29:9","IK 29:14","IK 29:19","IK 29:22","IK 30:1","IK 31:1","IK 32:1","KA 1:1","KA 2:1","KA 3:1","KA 3:2"],"Kislev":["KA 3:4","KA 4:1","KA 4:10","KA 4:14","KA 4:18","KA 4:25","KA 4:28","KA 4:35","KA 4:40","KA 4:44","KA 4:50","KA 4:54","KA 5:1","KA 6:1","KA 6:8","KA 7:1","KA 8:1","KA 9:1","LA, Title Page 1","LA, Compiler's Foreword 1","LA, Compiler's Foreword 9","LA 1:1","LA 1:13","LA 2:1","LA 3:1","LA 3:8","LA 4:1","LA 4:5","LA 4:11","LA 5:1"],"Tevet":["LA 5:7","LA 6:1","LA 6:7","LA 7:1","LA 7:6","LA 7:12","LA 8:1","LA 8:5","LA 9:1","LA 9:5","LA 10:1","LA 10:5","LA 11:1","LA 12:1","LA 12:5","LA 12:7","LA 12:10","LA 13:1","LA 13:6","LA 13:11","LA 14:1","LA 14:4","LA 15:1","LA 15:9","LA 16:1","LA 16:7","LA 17:1","LA 17:5","LA 18:1"],"Shevat":["LA 18:9","LA 19:1","LA 19:7","LA 19:10","LA 20:1","LA 20:5","LA 21:1","LA 21:6","LA 22:1","LA 22:6","LA 23:1","LA 23:8","LA 23:12","LA 24:1","LA 24:8","LA 24:12","LA 25:1","LA 25:6","LA 25:11","LA 26:1","LA 26:5","LA 26:7","LA 27:1","LA 27:6","LA 27:11","LA 28:1","LA 28:5","LA 29:1","LA 29:9","LA 29:15"],"Adar":["LA 29:18","LA 29:21","LA 30:1","LA 30:8","LA 31:1","LA 31:9","LA 31:11","LA 31:17","LA 32:1","LA 32:4","LA 33:1","LA 33:6","LA 33:9","LA 34:1","LA 34:6","LA 35:1","LA 35:4","LA 35:5","LA 35:8","LA 35:11","LA 36:1","LA 36:9","LA 37:1","LA 37:9","LA 37:12","LA 37:17","LA 37:19","LA 37:22","LA 37:26"],"Nisan":["LA 37:28","LA 38:1","LA 38:4","LA 38:6","LA 38:10","LA 38:14","LA 39:1","LA 39:6","LA 39:10","LA 39:15","LA 39:17","LA 39:19","LA 40:1","LA 40:5","LA 40:7","LA 40:14","LA 41:1","LA 41:5","LA 41:11","LA 41:16","LA 41:20","LA 41:22","LA 41:25","LA 42:1","LA 42:5","LA 42:10","LA 42:14","LA 42:16","LA 43:1","LA 43:6"],"Iyar":["LA 43:9","LA 44:1","LA 44:6","LA 44:9","LA 44:13","LA 44:17","LA 45:1","LA 45:3","LA 46:1","LA 46:4","LA 46:8","LA 46:11","LA 47:1","LA 48:1","LA 48:3","LA 48:7","LA 48:10","LA 49:1","LA 49:6","LA 49:12","LA 50:1","LA 50:6","LA 51:1","LA 51:4","LA 51:5","LA 52:1","LA 52:5","LA 52:7","LA 52:9"],"Sivan":["LA 53:1","LA 53:3","LA 53:6","SY, Chinukh Katan 1","SY, Chinukh Katan 10","SY, Chinukh Katan 12","SY 1:1","SY 1:6","SY 2:1","SY 3:1","SY 3:3","SY 4:1","SY 4:4","SY 4:8","SY 5:1","SY 6:1","SY 6:3","SY 6:6","SY 7:1","SY 7:4","SY 7:8","SY 7:10","SY 7:15","SY 7:19","SY 7:22","SY 8:1","SY 8:3","SY 9:1","SY 9:3","SY 9:6"],"Tamuz":["SY 10:1","SY 10:4","SY 11:1","SY 11:6","SY 12:1","SY 12:5","IT 1:1","IT 1:7","IT 2:1","IT 3:1","IT 3:4","IT 3:8","IT 4:1","IT 4:4","IT 4:9","IT 4:16","IT 5:1","IT 6:1","IT 6:7","IT 7:1","IT 7:8","IT 7:11","IT 8:1","IT 8:4","IT 9:1","IT 10:1","IT 10:5","IT 11:1","IT 11:6"],"Av":["IT 11:12","IT 12:1","IK 1:1","IK 1:6","IK 1:9","IK 2:1","IK 3:1","IK 3:9","IK 4:1","IK 4:5","IK 4:10","IK 4:13","IK 5:1","IK 5:6","IK 5:7","IK 5:10","IK 5:15","IK 5:20","IK 6:1","IK 6:9","IK 7:1","IK 7:6","IK 7:9","IK 7:12","IK 8:1","IK 8:4","IK 8:6","IK 8:8","IK 9:1","IK 9:3"],"Elul":["IK 10:1","IK 10:5","IK 10:8","IK 10:9","IK 10:13","IK 11:1","IK 11:4","IK 12:1","IK 12:6","IK 12:13","IK 12:16","IK 13:1","IK 13:6","IK 13:10","IK 14:1","IK 14:8","IK 15:1","IK 15:4","IK 15:9","IK 15:21","IK 15:30","IK 16:1","IK 16:5","IK 17:1","IK 17:7","IK 17:10","IK 18:1","IK 18:5","IK 19:1"]},"leap":{"Tishri":["IK 20:1","IK 20:5","IK 20:8","IK 20:13","IK 20:17","IK 20:20","IK 20:22","IK 20:25","IK 20:29","IK 20:34","IK 21:1","IK 21:5","IK 22:1","IK 22:5","IK 22:6","IK 22:13","IK 23:1","IK 23:4","IK 23:5","IK 23:8","IK 23:10","IK 23:12","IK 24:1","IK 24:6","IK 25:1","IK 25:5","IK 25:11","IK 25:17","IK 25:23","IK 25:26"],"Heshvan":["IK 25:27","IK 25:30","IK 25:36","IK 26:1","IK 26:4","IK 26:11","IK 26:15","IK 26:20","IK 26:22","IK 26:30","IK 27:2","IK 27:6","IK 27:8","IK 27:13","IK 27:17","IK 28:1","IK 28:6","IK 29:1","IK 29:9","IK 29:14","IK 29:19","IK 29:22","IK 30:1","IK 31:1","IK 32:1","KA 1:1","KA 2:1","KA 3:1","KA 3:4","KA 3:7"],"Kislev":["KA 4:1","KA 4:10","KA 4:14","KA 4:18","KA 4:24","KA 4:28","KA 4:35","KA 4:40","KA 4:44","KA 4:46","KA 4:50","KA 4:54","KA 5:1","KA 6:1","KA 6:8","KA 7:1","KA 8:1","KA 9:1","LA, Title Page 1","LA, Approbation 3:1","LA, Compiler's Foreword 1","LA, Compiler's Foreword 9","LA, Compiler's Foreword 13","LA 1:1","LA 1:13","LA 2:1","LA 3:1","LA 3:8","LA 4:1","LA 4:2"],"Tevet":["LA 4:5","LA 4:9","LA 4:12","LA 5:1","LA 6:1","LA 6:4","LA 6:8","LA 7:1","LA 7:6","LA 7:12","LA 8:1","LA 9:1","LA 9:5","LA 9:6","LA 10:1","LA 10:3","LA 10:7","LA 11:1","LA 12:1","LA 12:3","LA 12:5","LA 12:7","LA 12:10","LA 13:1","LA 13:5","LA 14:1","LA 14:2","LA 14:4","LA 15:1"],"Shevat":["LA 15:4","LA 15:9","LA 16:1","LA 17:1","LA 17:4","LA 17:7","LA 18:1","LA 18:4","LA 18:9","LA 19:1","LA 20:1","LA 20:4","LA 20:6","LA 21:1","LA 21:5","LA 21:7","LA 22:1","LA 23:1","LA 23:4","LA 23:5","LA 23:8","LA 23:10","LA 23:13","LA 24:1","LA 25:1","LA 25:4","LA 25:6","LA 25:7","LA 25:10","LA 25:15"],"Adar I":["LA 26:1","LA 27:1","LA 27:3","LA 27:4","LA 27:8","LA 27:11","LA 27:12","LA 28:1","LA 29:1","LA 29:5","LA 29:8","LA 29:9","LA 29:12","LA 29:15","LA 29:17","LA 30:1","LA 30:4","LA 30:6","LA 30:8","LA 30:14","LA 30:17","LA 31:1","LA 32:1","LA 32:2","LA 32:3","LA 32:4","LA 32:5","LA 32:6","LA 33:1","LA 34:1"],"Adar II":["LA 34:4","LA 34:6","LA 34:8","LA 35:1","LA 35:3","LA 35:4","LA 36:1","LA 36:5","LA 36:6","LA 36:9","LA 36:11","LA 37:1","LA 37:4","LA 37:9","LA 37:10","LA 37:12","LA 37:14","LA 37:15","LA 37:17","LA 37:19","LA 38:1","LA 38:3","LA 38:4","LA 38:6","LA 38:10","LA 38:14","LA 39:1","LA 39:10","LA 39:11"],"Nisan":["LA 39:14","LA 39:15","LA 39:17","LA 39:19","LA 40:1","LA 40:9","LA 40:10","LA 40:12","LA 40:14","LA 41:1","LA 41:3","LA 41:5","LA 41:7","LA 41:9","LA 41:11","LA 41:16","LA 41:25","LA 41:27","LA 42:1","LA 42:5","LA 42:6","LA 42:10","LA 42:14","LA 42:16","LA 42:20","LA 43:1","LA 43:9","LA 44:1","LA 44:6","LA 44:9"],"Iyar":["LA 44:13","LA 44:17","LA 45:1","LA 46:1","LA 46:3","LA 46:4","LA 46:5","LA 46:7","LA 46:11","LA 47:1","LA 48:1","LA 48:3","LA 48:4","LA 48:7","LA 48:9","LA 48:11","LA 49:1","LA 49:8","LA 49:10","LA 49:12","LA 49:13","LA 50:1","LA 50:6","LA 51:1","LA 51:5","LA 51:7","LA 51:9","LA 52:1","LA 52:5"],"Sivan":["LA 52:6","LA 52:7","LA 53:1","LA 53:3","LA 53:6","SY, Chinukh Katan 1","SY 1:1","SY 2:1","SY 2:4","SY 3:1","SY 3:3","SY 3:4","SY 4:1","SY 4:4","SY 4:8","SY 5:1","SY 6:1","SY 6:3","SY 6:6","SY 7:1","SY 7:4","SY 7:8","SY 7:10","SY 7:15","SY 7:17","SY 7:19","SY 7:20","SY 7:22","SY 7:23","SY 8:1"],"Tamuz":["SY 9:1","SY 9:3","SY 9:6","SY 10:1","SY 10:3","SY 10:4","SY 11:1","SY 11:6","SY 12:1","SY 12:5","IT 1:1","IT 1:7","IT 2:1","IT 3:1","IT 3:4","IT 3:8","IT 3:11","IT 4:1","IT 4:4","IT 4:6","IT 4:9","IT 5:1","IT 6:1","IT 6:7","IT 7:1","IT 7:8","IT 7:11","IT 8:1","IT 9:1"],"Av":["IT 10:1","IT 10:5","IT 11:1","IT 11:6","IT 11:12","IT 12:1","IK 1:1","IK 1:6","IK 1:9","IK 2:1","IK 3:1","IK 3:9","IK 4:1","IK 4:13","IK 5:1","IK 5:6","IK 5:10","IK 5:13","IK 5:15","IK 5:17","IK 6:1","IK 6:9","IK 7:1","IK 7:6","IK 7:9","IK 7:12","IK 8:1","IK 9:1","IK 9:3","IK 10:1"],"Elul":["IK 10:5","IK 10:9","IK 10:13","IK 11:1","IK 12:1","IK 12:3","IK 12:6","IK 12:10","IK 12:13","IK 12:16","IK 13:1","IK 14:1","IK 14:5","IK 15:1","IK 15:4","IK 15:9","IK 15:17","IK 15:21","IK 16:1","IK 16:5","IK 17:1","IK 17:7","IK 18:1","IK 18:5","IK 19:1","IK 19:4","IK 19:11","IK 19:14","IK 19:16"]}};
  const CITIES = [
    ['ירושלים', 31.778, 35.2354, 754, 40], ['תל אביב', 32.0853, 34.7818, 15, 18], ['חיפה', 32.794, 34.9896, 250, 30], ['צפת', 32.9646, 35.496, 850, 30],
    ['באר שבע', 31.2518, 34.7913, 280, 18], ['בני ברק', 32.0807, 34.8338, 30, 18], ['כפר חב״ד', 31.9886, 34.8522, 35, 18], ['חדרה', 32.434, 34.9197, 25, 18], ['נתניה', 32.3215, 34.8532, 30, 18],
    ['אשדוד', 31.8044, 34.6553, 20, 18], ['אשקלון', 31.6688, 34.5743, 30, 18], ['קריית גת', 31.61, 34.7642, 120, 18], ['קריית מלאכי', 31.7296, 34.7446, 60, 18], ['לוד', 31.951, 34.8881, 60, 18], ['רחובות', 31.8948, 34.8093, 50, 18],
    ['פתח תקווה', 32.084, 34.8878, 50, 18], ['בית שמש', 31.747, 34.9881, 300, 18], ['מודיעין', 31.8903, 35.0104, 280, 18], ['ביתר עילית', 31.6975, 35.1156, 720, 18], ['אלעד', 32.0523, 34.9512, 150, 18],
    ['נצרת עילית (נוף הגליל)', 32.7056, 35.3158, 480, 18], ['טבריה', 32.7959, 35.531, 0, 18], ['עפולה', 32.6078, 35.2897, 60, 18], ['קריית שמונה', 33.2073, 35.5695, 140, 18], ['נהריה', 33.0059, 35.0941, 15, 18], ['ערד', 31.2589, 35.2128, 600, 18], ['אילת', 29.5577, 34.9519, 20, 18]
  ].map(([name, lat, lon, elevation, candles]) => ({ name, lat, lon, elevation, candles, tz:'Asia/Jerusalem', israel:true })).concat([
    ['ניו יורק (ברוקלין)', 40.669, -73.9429, 20, 'America/New_York'], ['מיאמי', 25.7617, -80.1918, 2, 'America/New_York'], ['לוס אנג׳לס', 34.0522, -118.2437, 90, 'America/Los_Angeles'], ['טורונטו', 43.6532, -79.3832, 76, 'America/Toronto'],
    ['לונדון', 51.5074, -.1278, 25, 'Europe/London'], ['פריז', 48.8566, 2.3522, 35, 'Europe/Paris'], ['מוסקבה', 55.7558, 37.6173, 150, 'Europe/Moscow'], ['מלבורן', -37.8136, 144.9631, 30, 'Australia/Melbourne']
  ].map(([name, lat, lon, elevation, tz]) => ({ name, lat, lon, elevation, candles:18, tz, israel:false })));
  const DEFAULTS = { city:'ירושלים', lat:31.778, lon:35.2354, elevation:754, useElevation:true, tz:'Asia/Jerusalem', israel:true, candles:40, method:'chabad', nightDate:true, fields:[], events:[], source:'', message:'כאן כותבים הודעה, הקדשה או שם המקום', hidden:[], dates:[], backgrounds:{ main:'', own:{} } };

  /* ---------- small helpers ---------- */
  const DAY = 86400000, RAD = Math.PI / 180, GREG = new Map(), HEB = new Map(), CLOCK = new Map();
  const cached = (map, key, make) => { if (!map.has(key)) { if (map.size > 4000) map.clear(); map.set(key, make()); } return map.get(key); };
  const parts = (format, date) => Object.fromEntries(format.formatToParts(date).map(p => [p.type, p.value]));
  const gregFormat = tz => cached(GREG, tz, () => new Intl.DateTimeFormat('en-US', { timeZone:tz, year:'numeric', month:'numeric', day:'numeric' }));
  const hebFormat = new Intl.DateTimeFormat('en-u-ca-hebrew', { timeZone:'UTC', year:'numeric', month:'long', day:'numeric' });
  /* A civil day is counted as whole days since 1970, independent of clock changes. */
  const civilDay = (date, tz) => { const p = parts(gregFormat(tz), date); return Math.round(Date.UTC(+p.year, p.month - 1, +p.day) / DAY); };
  const weekday = day => ((day % 7) + 11) % 7;
  const letters = n => {
    let text = '', rest = n;
    for (const [value, letter] of [[400, 'ת'], [300, 'ש'], [200, 'ר'], [100, 'ק'], [90, 'צ'], [80, 'פ'], [70, 'ע'], [60, 'ס'], [50, 'נ'], [40, 'מ'], [30, 'ל'], [20, 'כ']]) while (rest >= value) { text += letter; rest -= value; }
    if (rest === 15) text += 'טו'; else if (rest === 16) text += 'טז'; else { if (rest >= 10) { text += 'י'; rest -= 10; } if (rest) text += 'אבגדהוזחט'[rest - 1]; }
    return text;
  };
  const gematria = n => { const text = letters(n); return text.length > 1 ? `${text.slice(0, -1)}״${text.slice(-1)}` : `${text}׳`; };

  /* ---------- Hebrew calendar ---------- */
  const MONTHS = { Tishri:'תשרי', Heshvan:'חשוון', Kislev:'כסלו', Tevet:'טבת', Shevat:'שבט', Adar:'אדר', 'Adar I':'אדר א׳', 'Adar II':'אדר ב׳', Nisan:'ניסן', Iyar:'אייר', Sivan:'סיוון', Tamuz:'תמוז', Av:'אב', Elul:'אלול' };
  const hebrew = day => cached(HEB, day, () => { const p = parts(hebFormat, new Date(day * DAY)); return { day:+p.day, month:p.month, year:+p.year }; });
  const isLeap = year => (7 * year + 1) % 19 < 7;
  const monthLength = day => { const h = hebrew(day), last = day - h.day + 30; return hebrew(last).month === h.month && hebrew(last).day === 30 ? 30 : 29; };
  const hebrewDateText = day => { const h = hebrew(day); return `${gematria(h.day)} ${MONTHS[h.month]} ${gematria(h.year % 1000)}`; };
  /* First day of a Hebrew year, searched from a close estimate. */
  const newYear = year => cached(HEB, `y${year}`, () => { let day = Math.round(Date.UTC(year - 3761, 8, 1) / DAY); while (!(hebrew(day).month === 'Tishri' && hebrew(day).day === 1)) day += 1; return day; });

  const PARSHIOT = ['בראשית', 'נח', 'לך לך', 'וירא', 'חיי שרה', 'תולדות', 'ויצא', 'וישלח', 'וישב', 'מקץ', 'ויגש', 'ויחי', 'שמות', 'וארא', 'בא', 'בשלח', 'יתרו', 'משפטים', 'תרומה', 'תצוה', 'כי תשא', 'ויקהל', 'פקודי', 'ויקרא', 'צו', 'שמיני', 'תזריע', 'מצורע', 'אחרי מות', 'קדושים', 'אמור', 'בהר', 'בחוקותי', 'במדבר', 'נשא', 'בהעלותך', 'שלח', 'קרח', 'חוקת', 'בלק', 'פינחס', 'מטות', 'מסעי', 'דברים', 'ואתחנן', 'עקב', 'ראה', 'שופטים', 'כי תצא', 'כי תבוא', 'ניצבים', 'וילך', 'האזינו'];
  const isFestival = (h, israel) => (h.month === 'Tishri' && (h.day <= 2 || h.day === 10 || (h.day >= 15 && h.day <= (israel ? 22 : 23))))
    || (h.month === 'Nisan' && h.day >= 15 && h.day <= (israel ? 21 : 22)) || (h.month === 'Sivan' && h.day >= 6 && h.day <= (israel ? 6 : 7));
  /*
   * The year's Shabbatot are split at fixed anchors (Pesach, Shavuot, 9 Av, Rosh Hashana).
   * Each stretch must end on a known portion, and that decides how many pairs are read together.
   */
  const portions = (year, israel) => cached(HEB, `p${year}${israel}`, () => {
    const start = newYear(year), end = newYear(year + 1), leap = isLeap(year), result = new Map(), shabbatot = [];
    for (let day = start + (israel ? 22 : 23); day < end + 14; day += 1) if (weekday(day) === 6 && !isFestival(hebrew(day), israel)) shabbatot.push(day);
    const find = (month, date) => { for (let day = start; day < end; day += 1) { const h = hebrew(day); if (h.month === month && h.day === date) return day; } };
    const pesach = find('Nisan', 15), shavuot = find('Sivan', 6), fast = find('Av', 9), list = (from, to) => shabbatot.filter(day => day > from && day < to);
    let next = 0;
    // `pairs` are the portions that may be joined with the following one, in the order they are joined.
    const fill = (days, last, pairs) => {
      const joined = new Set(); let need = (last - next + 1) - days.length;
      for (const pair of pairs) if (need > 0) { joined.add(pair); need -= 1; }
      for (const day of days) { if (joined.has(next)) { result.set(day, [next, next + 1]); next += 2; } else { result.set(day, [next]); next += 1; } }
    };
    const beforePesach = list(start, pesach), untilShavuot = list(pesach, shavuot), untilFast = list(shavuot, fast + 1), untilNewYear = list(fast, end), after = list(end, end + 14);
    fill(beforePesach, leap ? next + beforePesach.length - 1 : 24, [21]);
    fill(untilShavuot, leap ? next + untilShavuot.length - 1 : 33, [26, 28, 31]);
    fill(untilFast, 43, [41, 38]);
    fill(untilNewYear, after.length > 1 ? 50 : 51, [50]);
    fill(after, 52, []);
    return result;
  });
  const hebrewYearOfCycle = (day, israel) => { const h = hebrew(day); return h.month === 'Tishri' && h.day <= (israel ? 22 : 23) ? h.year - 1 : h.year; };
  /* The portion studied this week. On a festival Shabbat it is the next one that will be read. */
  function weekPortion(day, israel) {
    for (let shabbat = day + 6 - weekday(day), i = 0; i < 5; i += 1, shabbat += 7) {
      const h = hebrew(shabbat); if (h.month === 'Tishri' && h.day >= 14 && h.day <= (israel ? 22 : 23)) return 'וזאת הברכה';
      const found = portions(hebrewYearOfCycle(shabbat, israel), israel).get(shabbat);
      if (found) return found.map(index => PARSHIOT[index]).join('־');
    }
    return '';
  }

  /* ---------- sun ---------- */
  /* NOAA solar equations. Returns minutes after midnight UTC, or null when the sun does not reach the angle. */
  function sunAt(day, lat, lon, zenith, rising) {
    let minutes = 720 - 4 * lon;
    for (let i = 0; i < 3; i += 1) {
      const t = (day + 2440587.5 + minutes / 1440 - 2451545) / 36525, L = (280.46646 + t * (36000.76983 + .0003032 * t)) % 360, M = 357.52911 + t * (35999.05029 - .0001537 * t), e = .016708634 - t * (.000042037 + .0000001267 * t);
      const C = Math.sin(M * RAD) * (1.914602 - t * (.004817 + .000014 * t)) + Math.sin(2 * M * RAD) * (.019993 - .000101 * t) + Math.sin(3 * M * RAD) * .000289, omega = (125.04 - 1934.136 * t) * RAD;
      const lambda = (L + C - .00569 - .00478 * Math.sin(omega)) * RAD, tilt = (23 + (26 + (21.448 - t * (46.815 + t * (.00059 - .001813 * t))) / 60) / 60 + .00256 * Math.cos(omega)) * RAD, decl = Math.asin(Math.sin(tilt) * Math.sin(lambda)), y = Math.tan(tilt / 2) ** 2;
      const equation = 4 / RAD * (y * Math.sin(2 * L * RAD) - 2 * e * Math.sin(M * RAD) + 4 * e * y * Math.sin(M * RAD) * Math.cos(2 * L * RAD) - .5 * y * y * Math.sin(4 * L * RAD) - 1.25 * e * e * Math.sin(2 * M * RAD));
      const cosine = Math.cos(zenith * RAD) / (Math.cos(lat * RAD) * Math.cos(decl)) - Math.tan(lat * RAD) * Math.tan(decl);
      if (cosine < -1 || cosine > 1) return null;
      const angle = Math.acos(cosine) / RAD; minutes = 720 - 4 * (lon + (rising ? angle : -angle)) - equation;
    }
    return minutes;
  }
  function zmanim(day, s) {
    const dip = s.useElevation && s.elevation > 0 ? Math.acos(6356.9 / (6356.9 + s.elevation / 1000)) / RAD : 0;
    const at = (degrees, rising) => { const m = sunAt(day, s.lat, s.lon, 90 + degrees + dip, rising); return m === null ? null : day * DAY + m * 60000; };
    const sunrise = at(.8333, true), sunset = at(.8333, false), chabad = s.method === 'chabad';
    const from = chabad ? at(1.583, true) : s.method === 'mga' ? sunrise - 72 * 60000 : sunrise, to = chabad ? at(1.583, false) : s.method === 'mga' ? sunset + 72 * 60000 : sunset, hour = (to - from) / 12;
    const gra = (sunset - sunrise) / 12, noon = (sunrise + sunset) / 2;
    return {
      'עלות השחר':chabad ? at(16.9, true) : sunrise - 72 * 60000, 'הנץ החמה':sunrise, 'סוף זמן קריאת שמע':from + 3 * hour, 'סוף זמן תפילה':from + 4 * hour, 'חצות היום':noon,
      'מנחה גדולה':noon + (chabad ? hour : gra) / 2, 'מנחה קטנה':(chabad ? from + 9.5 * hour : sunrise + 9.5 * gra), 'פלג המנחה':(chabad ? from + 10.75 * hour : sunrise + 10.75 * gra), 'שקיעה':sunset, 'צאת הכוכבים':at(6, false), 'חצות הלילה':noon + DAY / 2, 'שעה זמנית':hour, sunset, tzeitShabbat:at(8.5, false)
    };
  }

  /* ---------- daily study ---------- */
  const CYCLE = Math.round(Date.UTC(1984, 3, 29) / DAY), OPENING = [['א־כא', 'כב־לג', 'לד־מה'], ['א־פג', 'פד־קסו', 'קסז־רמח'], ['א־קכב', 'קכג־רמה', 'רמו־שסה'], ['חלק א׳', 'חלק ב׳', 'חלק ג׳']];
  function chapter(index, table) {
    let rest = index;
    for (let i = 0; i < table.length; i += 1) { if (rest < table[i][1]) return { name:table[i][0], text:i < 4 ? OPENING[i][rest] : `פרק ${gematria(rest + 1)}`, number:rest + 1, i }; rest -= table[i][1]; }
    return null;
  }
  const THREE = RAMBAM.map(([name, count], i) => [name, i === 15 ? 5 : i === 20 ? 8 : count]);
  const rambamOne = day => { const r = chapter((day - CYCLE) % 1017, RAMBAM); return `${r.name}, ${r.i === 15 && r.number === 4 ? 'פרקים ד׳־ה׳' : r.text}`; };
  function rambamThree(day) {
    const first = ((day - CYCLE) % 339) * 3, list = [0, 1, 2].map(i => chapter(first + i, THREE)), groups = [];
    list.forEach(r => { const text = r.i === 20 && r.number === 8 ? 'ח׳־ט׳' : r.i < 4 ? r.text : gematria(r.number), last = groups.at(-1); if (last?.name === r.name) last.items.push(text); else groups.push({ name:r.name, items:[text], chapters:r.i >= 4 }); });
    return groups.map(g => `${g.name}, ${g.chapters ? (g.items.length > 1 ? 'פרקים ' : 'פרק ') : ''}${g.items.join(', ')}`).join(' · ');
  }
  function mitzvah(day) {
    const say = { "Maimonides’ Introduction to Sefer Hamitzvot":'הקדמת הרמב״ם', 'Nusach HaTefila':'נוסח התפילה', 'Order of Prayer':'סדר התפילה', 'Text of the Haggadah':'נוסח ההגדה' };
    const groups = [];
    MITZVOT[(day - CYCLE) % 339].split(', ').forEach(item => {
      const m = /^([PN])(\d+)$/.exec(item), kind = m ? (m[1] === 'P' ? 'עשה' : 'לא תעשה') : '', roots = /^Principles? (\d+)-(\d+)$/.exec(item), laws = /^Laws of Megillah and Chanukah Chapters (\d+)-(\d+)$/.exec(item);
      const text = m ? gematria(+m[2]) : roots ? `שורשים ${gematria(+roots[1])}־${gematria(+roots[2])}` : laws ? `הלכות מגילה וחנוכה, פרקים ${gematria(+laws[1])}־${gematria(+laws[2])}` : say[item] || item;
      if (kind && groups.at(-1)?.kind === kind) groups.at(-1).items.push(text); else groups.push({ kind, items:[text] });
    });
    return groups.map(g => `${g.kind ? `מצוות ${g.kind} ` : ''}${g.items.join(', ')}`).join(' · ');
  }
  const TEHILLIM = [0, 1, 10, 18, 23, 29, 35, 39, 44, 49, 55, 60, 66, 69, 72, 77, 79, 83, 88, 90, 97, 104, 106, 108, 113, 119, 119, 120, 135, 140, 145, 151];
  function tehillim(day) {
    const h = hebrew(day);
    if (h.day === 25) return 'קי״ט, א׳־צ״ו'; if (h.day === 26) return 'קי״ט, צ״ז־קע״ו';
    const last = h.day === 29 && monthLength(day) === 29 ? 150 : TEHILLIM[h.day + 1] - 1;
    return `${gematria(TEHILLIM[h.day])}־${gematria(h.day === 24 ? 118 : last)}`;
  }
  function tanya(day) {
    const h = hebrew(day), early = h.month === 'Tishri' || h.month === 'Heshvan' || (h.month === 'Kislev' && h.day < 19), table = TANYA[isLeap(early ? h.year - 1 : h.year) ? 'leap' : 'regular'];
    const code = table[h.month]?.[h.day - 1]; if (!code) return '';
    const m = /^(\w+)(?:, ([^\d]+?))? (\d+)(?::(\d+))?$/.exec(code), book = { LA:'ליקוטי אמרים', SY:'שער היחוד והאמונה', IT:'אגרת התשובה', IK:'אגרת הקודש', KA:'קונטרס אחרון' }[m[1]];
    return `${book}, ${m[2] ? { "Compiler's Foreword":'הקדמת המלקט', Approbation:'הסכמות', 'Title Page':'שער הספר', Introduction:'הקדמה', 'Chinukh Katan':'חינוך קטן' }[m[2]] || 'הקדמה' : `${m[1] === 'IK' || m[1] === 'KA' ? 'סימן' : 'פרק'} ${gematria(+m[3])}`}`;
  }
  const WEEKDAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'], ALIYOT = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שביעי'];

  function season(day, israel) {
    const h = hebrew(day), order = ['Tishri', 'Heshvan', 'Kislev', 'Tevet', 'Shevat', 'Adar', 'Adar I', 'Adar II', 'Nisan', 'Iyar', 'Sivan', 'Tamuz', 'Av', 'Elul'], at = order.indexOf(h.month);
    const winter = (at === 0 && h.day >= 22) || (at > 0 && at < 8) || (at === 8 && h.day < 15);
    let rain = false;
    if (israel) rain = (h.month === 'Heshvan' && h.day >= 7) || (at > 1 && at < 8) || (at === 8 && h.day < 15);
    else { const year = new Date(day * DAY).getUTCFullYear(), limit = Math.round(Date.UTC(year, 11, new Date(Date.UTC(year + 1, 1, 29)).getUTCMonth() === 1 ? 6 : 5) / DAY); rain = (day >= limit && at < 8) || (at > 2 && at < 8) || (at === 8 && h.day < 15); }
    return { gevurot:winter ? 'משיב הרוח ומוריד הגשם' : 'מוריד הטל', rain:rain ? 'ותן טל ומטר לברכה' : 'ותן ברכה' };
  }
  function omer(day) {
    const h = hebrew(day), n = h.month === 'Nisan' && h.day > 15 ? h.day - 15 : h.month === 'Iyar' ? h.day + 15 : h.month === 'Sivan' && h.day < 6 ? h.day + 44 : 0;
    if (!n) return ''; const weeks = Math.floor(n / 7), days = n % 7;
    return `היום ${n} לעומר${weeks ? ` (${weeks === 1 ? 'שבוע אחד' : `${weeks} שבועות`}${days ? ` ו־${days === 1 ? 'יום אחד' : `${days} ימים`}` : ''})` : ''}`;
  }

  /*
   * Which background fits this moment. Festivals and Shabbat begin at candle lighting
   * or sunset and last until nightfall; fasts that start in the morning follow the civil day.
   */
  const OCCASIONS = { shabbat:'שבת קודש', rosh_chodesh:'ראש חודש', rosh_hashana:'ראש השנה', yom_kippur:'יום כיפור', sukkot:'סוכות', simchat_torah:'שמחת תורה', chanukah:'חנוכה', tu_bishvat:'ט״ו בשבט', purim:'פורים', pesach:'פסח', lag_baomer:'ל״ג בעומר', shavuot:'שבועות', chassidic:'ימי חסידות', fast:'תענית' };
  function occasion(now = new Date(), settings = {}) {
    const s = { ...DEFAULTS, ...settings }, day = civilDay(now, s.tz), today = zmanim(day, s), time = now.getTime(), h = hebrew(day), late = today.sunset && time >= today.sunset, next = hebrew(day + 1), leap = isLeap(h.year), abroad = !s.israel;
    const holy = (d, date) => {
      if (weekday(d) === 6) return true;
      const { month, day:n } = date;
      return (month === 'Tishri' && (n <= 2 || n === 10 || n === 15 || n === 22 || (abroad && (n === 16 || n === 23)))) || (month === 'Nisan' && (n === 15 || n === 21 || (abroad && (n === 16 || n === 22)))) || (month === 'Sivan' && (n === 6 || (abroad && n === 7)));
    };
    const lights = today.sunset - s.candles * 60000, night = today.tzeitShabbat || today.sunset;
    // Holy days are kept until nightfall, and the next one begins before sunset.
    const at = holy(day, h) && time < night ? day : holy(day + 1, next) && time >= lights ? day + 1 : late ? day + 1 : day, x = hebrew(at), adar = leap ? 'Adar II' : 'Adar';
    const own = (s.dates || []).find(item => item.day === x.day && (item.month === x.month || (item.month === 'Adar' && x.month === adar)));
    if (own) return { key:'own', name:own.name, id:own.id };
    const is = (month, from, to = from) => x.month === month && x.day >= from && x.day <= to, found = key => ({ key });
    if (is('Tishri', 1, 2)) return found('rosh_hashana'); if (is('Tishri', 10)) return found('yom_kippur'); if (is('Tishri', 15, 21)) return found('sukkot'); if (is('Tishri', 22, abroad ? 23 : 22)) return found('simchat_torah');
    if (is('Nisan', 15, abroad ? 22 : 21)) return found('pesach'); if (is('Sivan', 6, abroad ? 7 : 6)) return found('shavuot');
    for (let back = 0; back < 8; back += 1) { const lit = hebrew(at - back); if (lit.month === 'Kislev' && lit.day === 25) return found('chanukah'); }
    if (weekday(at) === 6) return found('shabbat');
    if (is(adar, 14, 15)) return found('purim'); if (is('Shevat', 15)) return found('tu_bishvat'); if (is('Iyar', 18)) return found('lag_baomer');
    const fastDay = (month, n, early) => { for (const shift of [0, 1]) { const d = hebrew(at - shift); if (d.month === month && d.day === n && !early) return shift ? weekday(at - 1) === 6 : weekday(at) !== 6; } return false; };
    const esther = x.month === adar && (x.day === 13 ? weekday(at) !== 6 : x.day === 11 && weekday(at) === 4);
    if (fastDay('Av', 9)) return found('fast');
    if (at === day && (fastDay('Tishri', 3) || fastDay('Tamuz', 17) || is('Tevet', 10) || esther)) return found('fast');
    if (is('Kislev', 19, 20) || is('Shevat', 10, 11) || is('Nisan', 11) || is('Tamuz', 12, 13) || is('Elul', 18)) return found('chassidic');
    if ((x.day === 1 && x.month !== 'Tishri') || x.day === 30) return found('rosh_chodesh');
    return found('weekday');
  }

  /* ---------- all values ---------- */
  const clock = (time, tz, seconds, twelve) => Number.isFinite(time) ? cached(CLOCK, `${tz}${seconds}${twelve}`, () => new Intl.DateTimeFormat(twelve ? 'en-US' : 'he-IL', { timeZone:tz, hour:twelve ? 'numeric' : '2-digit', minute:'2-digit', ...(seconds ? { second:'2-digit' } : {}), hour12:Boolean(twelve) })).format(time) : '—';
  /* Printed minutes lean to the safe side: deadlines round down, beginnings round up. */
  const LATEST = new Set(['סוף זמן קריאת שמע', 'סוף זמן תפילה', 'שקיעה']);
  const safe = (name, value) => !Number.isFinite(value) ? value : (LATEST.has(name) ? Math.floor(value / 60000) : name.startsWith('חצות') ? Math.round(value / 60000) : Math.ceil(value / 60000)) * 60000;
  let external = {};
  const setExternal = values => { external = values && typeof values === 'object' ? values : {}; dayCache.key = ''; };
  function flatten(value, prefix = '', out = {}, depth = 0) {
    if (depth > 5 || Object.keys(out).length > 400) return out;
    if (Array.isArray(value)) { if (value.every(item => item && typeof item === 'object')) out[prefix] = value.map(item => Object.values(item).filter(x => typeof x !== 'object').join(' | ')).join('\n'); else out[prefix] = value.join('\n'); }
    else if (value && typeof value === 'object') Object.entries(value).forEach(([key, item]) => flatten(item, prefix ? `${prefix}.${key}` : key, out, depth + 1));
    else if (prefix) out[prefix] = String(value ?? '');
    return out;
  }

  /* Filled by feeds.js: the daily saying by civil day, and hourly weather for the chosen place. */
  let feeds = { hayom:{}, weather:[] };
  const setFeeds = value => { feeds = { ...feeds, ...value }; };
  const SKY = { clearsky:['בהיר', '☀️'], fair:['נאה', '🌤️'], partlycloudy:['מעונן חלקית', '⛅'], cloudy:['מעונן', '☁️'], fog:['ערפל', '🌫️'], rain:['גשם', '🌧️'], sleet:['גשם ושלג', '🌨️'], snow:['שלג', '❄️'] };
  function sky(code) {
    const [, power, name, shower, thunder] = /^(light|heavy)?s?(clearsky|fair|partlycloudy|cloudy|fog|rain|sleet|snow)(showers)?(andthunder)?/.exec(code || '') || []; if (!name) return ['', ''];
    let [text, sign] = SKY[name]; if (shower && name === 'rain') text = 'ממטרים'; if (power) text += power === 'light' ? (text === 'ממטרים' ? ' קלים' : ' קל') : (text === 'ממטרים' ? ' חזקים' : ' חזק'); return thunder ? [`${text} וסופות רעמים`, '⛈️'] : [text, sign];
  }
  function weather(now, s) {
    const time = now.getTime(), hours = feeds.weather, current = hours.findLast(hour => hour[0] <= time), empty = { 'טמפרטורה':'', 'מזג אוויר':'', 'סמל מזג אוויר':'', 'תחזית היום':'', 'תחזית לימים הבאים':'' };
    if (!current || time - current[0] > 3 * 3600000) return empty;
    const today = civilDay(now, s.tz), degree = value => `\u2066${Math.round(value)}°\u2069`, [text, sign] = sky(current[2]);
    const range = day => {
      const list = hours.filter(hour => civilDay(new Date(hour[0]), s.tz) === day), noon = day * DAY + 10 * 3600000; if (list.length < 3 && !list.some(hour => hour[3] !== null)) return null;
      if (day === today && +clock(list[0][0], s.tz).slice(0, 2) > 8) return null; // the morning is missing, so the range would be wrong
      const inside = list.filter(hour => civilDay(new Date(hour[0] + 6 * 3600000 - 1), s.tz) === day), all = [...list.map(hour => hour[1]), ...inside.flatMap(hour => [hour[3], hour[4]]).filter(value => value !== null)], middle = list.reduce((best, hour) => Math.abs(hour[0] - noon) < Math.abs(best[0] - noon) ? hour : best);
      return `${degree(Math.min(...all))} עד ${degree(Math.max(...all))}, ${sky(middle[2])[0]}`;
    };
    return { 'טמפרטורה':degree(current[1]), 'מזג אוויר':`${degree(current[1])} ${text}`, 'סמל מזג אוויר':sign, 'תחזית היום':range(today) || '', 'תחזית לימים הבאים':[1, 2, 3].map(i => [today + i, range(today + i)]).filter(item => item[1]).map(([day, value]) => `${weekday(day) === 6 ? 'שבת' : `יום ${WEEKDAYS[weekday(day)]}`} | ${value}`).join('\n') };
  }

  const dayCache = { key:'', value:null };
  /* Everything that stays the same between midnight, sunset and settings changes. */
  function daily(now, s) {
    const day = civilDay(now, s.tz), today = zmanim(day, s), night = s.nightDate && today.sunset && now >= today.sunset, key = `${day}|${night}|${JSON.stringify({ ...s, backgrounds:0, dates:0 })}|${JSON.stringify(external)}`;
    if (dayCache.key === key) return dayCache.value;
    const hebrewDay = night ? day + 1 : day, time = value => clock(value, s.tz), friday = day + ((5 - weekday(day)) + 7) % 7, eve = zmanim(friday, s), exit = zmanim(friday + 1, s), blessing = season(day, s.israel);
    const list = names => names.filter(name => !s.hidden.includes(name)).map(name => `${name} | ${time(safe(name, today[name]))}`).join('\n');
    const groups = [
      ['תאריך', { 'תאריך עברי':hebrewDateText(hebrewDay), 'תאריך לועזי':new Date(day * DAY).toLocaleDateString('he-IL', { timeZone:'UTC' }), 'יום בשבוע':weekday(day) === 6 ? 'שבת קודש' : `יום ${WEEKDAYS[weekday(day)]}`, 'פרשת השבוע':weekPortion(night && weekday(day) === 6 ? day + 1 : day, s.israel), 'גבורות':blessing.gevurot, 'ברכת השנים':blessing.rain, 'ספירת העומר':omer(hebrewDay) }],
      ['זמני היום', { ...Object.fromEntries(['עלות השחר', 'הנץ החמה', 'סוף זמן קריאת שמע', 'סוף זמן תפילה', 'חצות היום', 'מנחה גדולה', 'מנחה קטנה', 'פלג המנחה', 'שקיעה', 'צאת הכוכבים', 'חצות הלילה'].map(name => [name, time(safe(name, today[name]))])), 'כניסת שבת':time(safe('שקיעה', eve.sunset - s.candles * 60000)), 'צאת שבת':time(safe('', exit.tzeitShabbat)), 'לוח זמנים מלא':list(['הנץ החמה', 'סוף זמן קריאת שמע', 'סוף זמן תפילה', 'חצות היום', 'מנחה גדולה', 'שקיעה', 'צאת הכוכבים']), 'עיר':s.city }],
      ['לימוד יומי', { 'חומש יומי':`${weekPortion(day, s.israel)}, ${ALIYOT[weekday(day)]}`, 'תהילים יומי':tehillim(day), 'תניא יומי':tanya(day), 'רמב״ם פרק אחד':rambamOne(day), 'רמב״ם שלושה פרקים':rambamThree(day), 'ספר המצוות':mitzvah(day) }],
      ['השדות שלי', { 'הודעה':s.message, ...Object.fromEntries(s.fields.filter(f => f[0]).map(([name, value]) => [name, value])) }],
      ['מקור חיצוני', flatten(external)]
    ].filter(([, values]) => Object.keys(values).length);
    dayCache.key = key; dayCache.value = groups; return groups;
  }
  function events(now, s) {
    const list = s.events.filter(e => e.title && /^\d\d:\d\d$/.test(e.time)).sort((a, b) => a.time.localeCompare(b.time)); if (!list.length) return null;
    const p = clock(now.getTime(), s.tz), next = list.find(e => e.time > p), left = next ? (+next.time.slice(0, 2) * 60 + +next.time.slice(3)) - (+p.slice(0, 2) * 60 + +p.slice(3)) : 0;
    return { 'האירוע הבא':next ? next.title : 'אין עוד אירועים היום', 'שעת האירוע הבא':next?.time || '', 'זמן עד האירוע הבא':next ? (left >= 60 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} שעות` : left === 1 ? 'דקה' : `${left} דקות`) : '', 'לוח אירועים':list.map(e => `${e.title} | ${e.time}`).join('\n') };
  }
  function groups(now = new Date(), settings = {}) {
    const s = { ...DEFAULTS, ...settings }, planned = events(now, s);
    return [['שעון', { 'שעה':clock(now.getTime(), s.tz), 'שעה עם שניות':clock(now.getTime(), s.tz, true), 'שעון 770':`\u2066${clock(now.getTime(), 'America/New_York', false, true)}\u2069` }], ...daily(now, s).slice(0, 3), ['היום יום', { 'היום יום':feeds.hayom[civilDay(now, s.tz)] || '' }], ['מזג אוויר', weather(now, s)], ...(planned ? [['אירועים', planned]] : []), ...daily(now, s).slice(3)];
  }
  const values = (now, settings) => Object.assign({}, ...groups(now, settings).map(([, items]) => items));
  const hasFields = text => /\{[^{}\n]+\}/.test(text || '');
  /* A line, or a part of a line between dots (·), whose value was switched off disappears with its label. */
  const shown = (text, hidden) => { const value = String(text || ''); const off = part => [...part.matchAll(/\{([^{}\n]+)\}/g)].some(m => hidden.includes(m[1].trim()));
    return hidden.length && hasFields(value) ? value.split('\n').flatMap(line => { if (!off(line)) return [line]; const kept = line.split(' · ').filter(part => !off(part)); return kept.length ? [kept.join(' · ')] : []; }).join('\n') : value; };
  const isHidden = (text, hidden = []) => hidden.length > 0 && hasFields(text) && !shown(text, hidden).trim();
  /* Unknown names stay visible, so a typing mistake is noticed. */
  const put = (text, live) => text.replace(/\{([^{}\n]+)\}/g, (all, name) => Object.hasOwn(live, name.trim()) ? live[name.trim()] : all);
  /* A line whose values are all empty right now is left out, and in a line of parts between dots, a part whose value is empty right now is left out. */
  const resolve = (text, live, hidden = []) => shown(text, hidden).split('\n').filter(line => { const names = [...line.matchAll(/\{([^{}\n]+)\}/g)]; return !names.length || names.some(m => put(m[0], live)); }).map(line => line.includes(' · ') ? line.split(' · ').filter(part => !/^\{[^{}]+\}$/.test(part.trim()) || put(part.trim(), live)).map(part => put(part, live)).join(' · ') : put(line, live)).join('\n');

  return { CITIES, DEFAULTS, groups, values, resolve, hasFields, isHidden, setExternal, setFeeds, occasion, OCCASIONS, MONTHS, _test:{ zmanim, hebrewDateText, hebrew, portions, weekPortion, PARSHIOT, rambamOne, rambamThree, tehillim, tanya, mitzvah, season, omer, civilDay, sky } };
})();
