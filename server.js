// استيراد المكتبات الأساسية
const express = require("express");
const fetch = require("node-fetch");
const JSONStream = require("JSONStream");

// إنشاء تطبيق Express
const app = express();

// إعداد مسار (endpoint) جديد لاستقبال الطلبات
// سيكون الرابط بهذا الشكل: /get-styles?fileId=xxxx
app.get("/get-styles", async (req, res) => {
  // 1. الحصول على ID الملف من الرابط
  const fileId = req.query.fileId;
  if (!fileId) {
    return res.status(400).json({ error: "File ID is required" });
  }

  // 2. الحصول على رمز Figma من ملف .env الآمن
  const figmaToken = process.env.FIGMA_TOKEN;
  if (!figmaToken) {
    return res.status(500).json({ error: "Figma token not configured on server" });
  }

  // 3. بناء عنوان URL الخاص بـ Figma API
  const url = https://api.figma.com/v1/files/${fileId};

  try {
    console.log(Fetching data for file: ${fileId});

    // 4. إرسال الطلب إلى Figma API مع تمرير رمز الوصول
    const figmaResponse = await fetch(url, {
      headers: {
        "X-Figma-Token": figmaToken,
      },
    });

    if (!figmaResponse.ok) {
      throw new Error(Figma API responded with ${figmaResponse.status});
    }

    // 5. هذه هي الخطوة السحرية: تحليل الاستجابة كـ "تدفق"
    const collectedStyles = [];
    
    // أنشئ محلل JSON يبحث عن أي كائن داخل مسار styles في أي مكان بالملف
    const parser = JSONStream.parse("document..styles.*");

    // عند العثور على كل كائن "style"
    parser.on("data", (style) => {
      // قم بتبسيطه واستخراج ما يهمك فقط
      if (style.name && style.styleType) {
        collectedStyles.push({
          id: style.id,
          name: style.name,
          type: style.styleType,
        });
      }
    });

    // عند انتهاء التحليل بالكامل
    parser.on("end", () => {
      console.log(Finished parsing. Found ${collectedStyles.length} styles.);
      // 6. أرسل البيانات النظيفة والصغيرة فقط كاستجابة
      res.json({ styles: collectedStyles });
    });
    
    // عند حدوث خطأ أثناء التحليل
    parser.on("error", (err) => {
        console.error("Stream parsing error:", err);
        if (!res.headersSent) {
            res.status(500).json({ error: "Error parsing Figma data stream" });
        }
    });

    // ابدأ بتمرير جسم الاستجابة (البيانات الضخمة) إلى المحلل
    figmaResponse.body.pipe(parser);

  } catch (error) {
    console.error("Error fetching from Figma:", error);
    if (!res.headersSent) {
        res.status(500).json({ error: error.message });
    }
  }
});

// تشغيل الخادم
const listener = app.listen(process.env.PORT || 3000, () => {
  console.log("Your app is listening on port " + listener.address().port);
});
