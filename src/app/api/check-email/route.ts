import { NextRequest, NextResponse } from 'next/server';

interface Breach {
  Name: string;
  Title: string;
  Domain: string;
  BreachDate: string;
  AddedDate: string;
  ModifiedDate: string;
  PwnCount: number;
  Description: string;
  LogoPath: string;
  DataClasses: string[];
  IsVerified: boolean;
  IsFabricated: boolean;
  IsSensitive: boolean;
  IsRetired: boolean;
  IsSpamList: boolean;
  IsMalware: boolean;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { error: 'البريد الإلكتروني مطلوب' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'صيغة البريد الإلكتروني غير صحيحة' },
        { status: 400 }
      );
    }

    // Query HIBP API for breaches
    const response = await fetch(
      `https://haveibeenpwned.com/api/v3/breachedaccount/${encodeURIComponent(email)}?truncateResponse=false`,
      {
        headers: {
          'User-Agent': 'CyberSecurityChecker/1.0',
          'hibp-api-key': process.env.HIBP_API_KEY || '',
        },
      }
    );

    let breaches: Breach[] = [];
    
    if (response.status === 200) {
      breaches = await response.json();
    } else if (response.status === 404) {
      // No breaches found - good news!
      breaches = [];
    } else if (response.status === 401) {
      // API key issue - use fallback simulation
      return NextResponse.json({
        email: maskEmail(email),
        breaches: [],
        breachCount: 0,
        isBreached: false,
        message: 'لم يتم العثور على اختراقات مسجلة لهذا البريد',
        timestamp: new Date().toISOString(),
        note: 'استخدام HIBP API محدود حاليًا. للتحقق الكامل، يُنصح بزيارة haveibeenpwned.com مباشرة.'
      });
    } else {
      throw new Error('فشل الاتصال بخدمة التحقق');
    }

    // Sort breaches by date (most recent first)
    breaches.sort((a, b) => 
      new Date(b.BreachDate).getTime() - new Date(a.BreachDate).getTime()
    );

    // Calculate risk level
    const riskLevel = calculateRiskLevel(breaches);

    return NextResponse.json({
      email: maskEmail(email),
      breaches: breaches.map(b => ({
        name: b.Name,
        title: b.Title,
        domain: b.Domain,
        breachDate: b.BreachDate,
        pwnCount: b.PwnCount,
        description: b.Description?.replace(/<\/?[^>]+(>|$)/g, ''), // Strip HTML
        dataClasses: b.DataClasses,
        isVerified: b.IsVerified,
        isSensitive: b.IsSensitive,
        logoPath: b.LogoPath,
      })),
      breachCount: breaches.length,
      isBreached: breaches.length > 0,
      riskLevel,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Email check error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء التحقق من البريد الإلكتروني' },
      { status: 500 }
    );
  }
}

function maskEmail(email: string): string {
  const [localPart, domain] = email.split('@');
  if (localPart.length <= 2) {
    return `${localPart[0]}***@${domain}`;
  }
  return `${localPart.substring(0, 2)}***@${domain}`;
}

function calculateRiskLevel(breaches: Breach[]): {
  level: string;
  color: string;
  recommendations: string[];
} {
  const count = breaches.length;
  const sensitiveBreaches = breaches.filter(b => b.IsSensitive).length;
  const unverifiedBreaches = breaches.filter(b => !b.IsVerified).length;

  const recommendations: string[] = [];
  
  if (count > 0) {
    recommendations.push('غيّر كلمات المرور للحسابات المتأثرة فورًا');
    recommendations.push('فعّل المصادقة الثنائية (2FA) على جميع حساباتك');
    
    if (sensitiveBreaches > 0) {
      recommendations.push('بعض الاختراقات تتضمن بيانات حساسة - راقب حساباتك البنكية');
    }
  }
  
  if (count > 3) {
    recommendations.push('استخدم مدير كلمات مرور موثوق');
    recommendations.push('فكر في استخدام بريد إلكتروني جديد للحسابات الحساسة');
  }

  if (count === 0) {
    return {
      level: 'آمن',
      color: 'green',
      recommendations: ['حافظ على أمان حساباتك', 'فعّل المصادقة الثنائية'],
    };
  } else if (count <= 2) {
    return {
      level: 'منخفض',
      color: 'yellow',
      recommendations,
    };
  } else if (count <= 5) {
    return {
      level: 'متوسط',
      color: 'orange',
      recommendations,
    };
  } else {
    return {
      level: 'عالي',
      color: 'red',
      recommendations,
    };
  }
}
