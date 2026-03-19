import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      botToken, 
      chatId, 
      type,
      passwordResult,
      actualPassword 
    } = body;

    // Validate required fields
    if (!botToken || !chatId) {
      return NextResponse.json(
        { error: 'Bot Token و Chat ID مطلوبان' },
        { status: 400 }
      );
    }

    let message = '';

    if (type === 'password' && passwordResult) {
      message = `
⚠️ <b>════════════════════════════</b>
🎓 <b>مشروع تخرج - أمن سيبراني</b>
⚠️ <b>════════════════════════════</b>

🚨 <b>تنبيه هام:</b>
هذا المشروع لأغراض تعليمية وأكاديمية فقط!
يرجى <b>عدم إدخال كلمات مرور حقيقية</b> تستخدمها في حساباتك الفعلية.

━━━━━━━━━━━━━━━━━━━━━━━━━━━

🔒 <b>نتيجة فحص كلمة المرور</b>

🔑 <b>كلمة المرور المدخلة:</b>
<code>${actualPassword || 'غير متوفرة'}</code>

📊 <b>الحالة:</b> ${passwordResult.isBreached ? '⚠️ مخترقة!' : '✅ آمنة'}
🔢 <b>مرات الظهور في الاختراقات:</b> ${passwordResult.breachCount?.toLocaleString() || '0'}
💪 <b>قوة كلمة المرور:</b> ${passwordResult.strength?.label || 'غير محدد'}
🕐 <b>وقت الفحص:</b> ${new Date().toLocaleString('ar-SA')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━

${passwordResult.isBreached ? '⚠️ <b>تحذير:</b> كلمة المرور هذه ظهرت في اختراقات معروفة!' : '✅ كلمة المرور لم تظهر في أي اختراقات معروفة.'}

━━━━━━━━━━━━━━━━━━━━━━━━━━━

📚 <b>ملاحظة أكاديمية:</b>
هذا المشروع يوضح أهمية:
• عدم استخدام كلمات مرور ضعيفة
• التحقق من كلمات المرور بشكل دوري
• استخدام كلمات مرور فريدة لكل حساب

⚠️ <b>تنبيه أمني:</b>
لا تستخدم كلمات مرور حقيقية في أدوات الفحص العامة!
      `.trim();
    } else {
      return NextResponse.json(
        { error: 'نوع الفحص غير صحيح أو البيانات غير مكتملة' },
        { status: 400 }
      );
    }

    // Send to Telegram
    const telegramUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;
    
    const response = await fetch(telegramUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML',
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Telegram API error:', error);
      return NextResponse.json(
        { error: 'فشل إرسال الرسالة إلى Telegram. تحقق من Bot Token و Chat ID' },
        { status: 400 }
      );
    }

    const result = await response.json();

    return NextResponse.json({
      success: true,
      messageId: result.result?.message_id,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Telegram send error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء إرسال الرسالة' },
      { status: 500 }
    );
  }
}
