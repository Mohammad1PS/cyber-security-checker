import { NextRequest, NextResponse } from 'next/server';

// Hash password using SHA-1
async function sha1Hash(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-1', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { password } = body;

    if (!password) {
      return NextResponse.json(
        { error: 'كلمة المرور مطلوبة' },
        { status: 400 }
      );
    }

    // Hash the password
    const hash = await sha1Hash(password);
    const prefix = hash.substring(0, 5);
    const suffix = hash.substring(5);

    // Query HIBP API using k-anonymity (only sends first 5 chars of hash)
    const response = await fetch(
      `https://api.pwnedpasswords.com/range/${prefix}`,
      {
        headers: {
          'User-Agent': 'CyberSecurityChecker/1.0',
        },
      }
    );

    if (!response.ok) {
      throw new Error('فشل الاتصال بخدمة التحقق');
    }

    const data = await response.text();
    const lines = data.split('\n');
    
    let breachCount = 0;
    for (const line of lines) {
      const [hashSuffix, count] = line.trim().split(':');
      if (hashSuffix === suffix) {
        breachCount = parseInt(count, 10);
        break;
      }
    }

    // Calculate password strength
    const strength = calculatePasswordStrength(password);

    return NextResponse.json({
      hash: hash.substring(0, 8) + '...', // Only show first 8 chars for security
      breachCount,
      isBreached: breachCount > 0,
      strength,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Password check error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء التحقق من كلمة المرور' },
      { status: 500 }
    );
  }
}

function calculatePasswordStrength(password: string): {
  score: number;
  label: string;
  color: string;
  suggestions: string[];
} {
  let score = 0;
  const suggestions: string[] = [];

  // Length check
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (password.length >= 16) score += 1;
  
  // Character variety
  if (/[a-z]/.test(password)) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password)) score += 2;

  // Generate suggestions
  if (password.length < 12) suggestions.push('استخدم 12 حرفًا على الأقل');
  if (!/[A-Z]/.test(password)) suggestions.push('أضف أحرفًا كبيرة');
  if (!/[a-z]/.test(password)) suggestions.push('أضف أحرفًا صغيرة');
  if (!/[0-9]/.test(password)) suggestions.push('أضف أرقامًا');
  if (!/[^a-zA-Z0-9]/.test(password)) suggestions.push('أضف رموزًا خاصة');

  // Determine label and color
  let label: string;
  let color: string;
  
  if (score <= 2) {
    label = 'ضعيفة جدًا';
    color = 'red';
  } else if (score <= 4) {
    label = 'ضعيفة';
    color = 'orange';
  } else if (score <= 6) {
    label = 'متوسطة';
    color = 'yellow';
  } else if (score <= 7) {
    label = 'قوية';
    color = 'green';
  } else {
    label = 'قوية جدًا';
    color = 'emerald';
  }

  return { score: Math.min(score, 8), label, color, suggestions };
}
