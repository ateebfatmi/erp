export type DispatchChannel = 'SMS' | 'WHATSAPP';

export type DispatchTriggerType =
  | 'RFID_GATE_ABSENTEE'
  | 'FEE_DUE_REMINDER'
  | 'EXAM_HALL_TICKET_RELEASED'
  | 'BUS_DELAY_ALERT'
  | 'EMERGENCY_WEATHER_CLOSURE';

export interface MessageTemplate {
  id: string;
  triggerType: DispatchTriggerType;
  title: string;
  channel: DispatchChannel;
  dltTemplateId: string;
  templateBody: string;
  variables: string[];
}

export interface DispatchRecord {
  id: string;
  triggerType: DispatchTriggerType;
  channel: DispatchChannel;
  recipientName: string;
  recipientPhone: string;
  studentName: string;
  content: string;
  dltTemplateId: string;
  status: 'QUEUED' | 'SENT' | 'DELIVERED' | 'FAILED';
  dispatchedAt: string;
  deliveryLatencyMs: number;
}

export const APPROVED_TEMPLATES: MessageTemplate[] = [
  {
    id: 'tmpl-01',
    triggerType: 'RFID_GATE_ABSENTEE',
    title: 'Morning Gate Assembly Absentee Alert',
    channel: 'SMS',
    dltTemplateId: 'DLT-TE-100729481920',
    templateBody:
      'Dear Guardian, your ward {{student_name}} ({{class_name}}) was marked ABSENT at school morning assembly on {{date}}. Please notify the school infirmary/admin if this is in error. - DPGA Delhi',
    variables: ['student_name', 'class_name', 'date'],
  },
  {
    id: 'tmpl-02',
    triggerType: 'FEE_DUE_REMINDER',
    title: 'Quarterly Tuition Due WhatsApp Notice',
    channel: 'WHATSAPP',
    dltTemplateId: 'WA-MSG-BIZ-49281',
    templateBody:
      'Hello {{guardian_name}}, gentle reminder that Quarter 4 tuition dues of ₹{{amount}} for {{student_name}} ({{class_name}}) are due by {{due_date}}. Pay securely online: {{pay_link}}',
    variables: ['guardian_name', 'amount', 'student_name', 'class_name', 'due_date', 'pay_link'],
  },
  {
    id: 'tmpl-03',
    triggerType: 'EXAM_HALL_TICKET_RELEASED',
    title: 'CBSE Board Examination Admit Card Release',
    channel: 'WHATSAPP',
    dltTemplateId: 'WA-MSG-BIZ-99120',
    templateBody:
      'Official Notice: CBSE Hall Ticket & Admit Card for {{student_name}} ({{class_name}}) has been verified and released with QR seal. Download now from the VidyaOS parent portal.',
    variables: ['student_name', 'class_name'],
  },
  {
    id: 'tmpl-04',
    triggerType: 'BUS_DELAY_ALERT',
    title: 'Fleet Delay & Live Telematics Notification',
    channel: 'SMS',
    dltTemplateId: 'DLT-TE-100738491029',
    templateBody:
      'VidyaOS Fleet Alert: Bus Route {{route_no}} for {{student_name}} is experiencing a {{delay_mins}} min delay due to traffic at {{location}}. Track live: {{tracking_link}}',
    variables: ['route_no', 'student_name', 'delay_mins', 'location', 'tracking_link'],
  },
  {
    id: 'tmpl-05',
    triggerType: 'EMERGENCY_WEATHER_CLOSURE',
    title: 'Emergency Weather / District Closure Advisory',
    channel: 'SMS',
    dltTemplateId: 'DLT-TE-100711928473',
    templateBody:
      'URGENT NOTICE: Delhi Public Global Academy will remain CLOSED on {{date}} per District Magistrate severe weather directives. All classes will be conducted virtually on VidyaOS.',
    variables: ['date'],
  },
];

export const INITIAL_DISPATCH_LOGS: DispatchRecord[] = [
  {
    id: 'msg-01',
    triggerType: 'RFID_GATE_ABSENTEE',
    channel: 'SMS',
    recipientName: 'Shri Rajesh Mehta',
    recipientPhone: '+91 98765 43210',
    studentName: 'Aarav Mehta',
    content:
      'Dear Guardian, your ward Aarav Mehta (Class 10-A) was marked ABSENT at school morning assembly on 01-Dec-2026. Please notify the school infirmary/admin if this is in error. - DPGA Delhi',
    dltTemplateId: 'DLT-TE-100729481920',
    status: 'DELIVERED',
    dispatchedAt: '2026-12-01 08:35 AM',
    deliveryLatencyMs: 1420,
  },
  {
    id: 'msg-02',
    triggerType: 'FEE_DUE_REMINDER',
    channel: 'WHATSAPP',
    recipientName: 'Mrs. Sunita Sharma',
    recipientPhone: '+91 98112 23344',
    studentName: 'Diya Sharma',
    content:
      'Hello Mrs. Sunita Sharma, gentle reminder that Quarter 4 tuition dues of ₹19,500 for Diya Sharma (Class 6-B) are due by 15-Jan-2027. Pay securely online: vidyaos.edu/pay/d921',
    dltTemplateId: 'WA-MSG-BIZ-49281',
    status: 'DELIVERED',
    dispatchedAt: '2026-12-01 09:00 AM',
    deliveryLatencyMs: 820,
  },
  {
    id: 'msg-03',
    triggerType: 'BUS_DELAY_ALERT',
    channel: 'SMS',
    recipientName: 'Mr. Arvind Saxena',
    recipientPhone: '+91 98223 34455',
    studentName: 'Kunal Saxena',
    content:
      'VidyaOS Fleet Alert: Bus Route 4 for Kunal Saxena is experiencing a 15 min delay due to traffic at Vasant Vihar flyover. Track live: vidyaos.edu/track/b4',
    dltTemplateId: 'DLT-TE-100738491029',
    status: 'DELIVERED',
    dispatchedAt: '2026-12-01 07:45 AM',
    deliveryLatencyMs: 1100,
  },
  {
    id: 'msg-04',
    triggerType: 'EXAM_HALL_TICKET_RELEASED',
    channel: 'WHATSAPP',
    recipientName: 'Dr. Vivek Sengupta',
    recipientPhone: '+91 98334 45566',
    studentName: 'Kabir Sengupta',
    content:
      'Official Notice: CBSE Hall Ticket & Admit Card for Kabir Sengupta (Class 10-A) has been verified and released with QR seal. Download now from the VidyaOS parent portal.',
    dltTemplateId: 'WA-MSG-BIZ-99120',
    status: 'DELIVERED',
    dispatchedAt: '2026-11-30 04:15 PM',
    deliveryLatencyMs: 950,
  },
];

/**
 * Interpolates variables into a template string
 */
export function interpolateTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{([^}]+)\}\}/g, (_, key) => {
    const cleanKey = key.trim();
    return values[cleanKey] ?? `[${cleanKey}]`;
  });
}

/**
 * Simulates triggering an automated broadcast batch
 */
export function triggerAutomatedBatch(
  triggerType: DispatchTriggerType,
  recipients: Array<{ name: string; phone: string; studentName: string; customData: Record<string, string> }>
): DispatchRecord[] {
  const template = APPROVED_TEMPLATES.find((t) => t.triggerType === triggerType);
  if (!template) {
    throw new Error(`No approved DLT/WhatsApp template found for trigger: ${triggerType}`);
  }

  const now = new Date();
  const timeStr = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

  return recipients.map((r, idx) => {
    const content = interpolateTemplate(template.templateBody, {
      guardian_name: r.name,
      student_name: r.studentName,
      date: now.toISOString().split('T')[0],
      ...r.customData,
    });

    return {
      id: `batch-${Date.now()}-${idx}`,
      triggerType,
      channel: template.channel,
      recipientName: r.name,
      recipientPhone: r.phone,
      studentName: r.studentName,
      content,
      dltTemplateId: template.dltTemplateId,
      status: 'DELIVERED',
      dispatchedAt: timeStr,
      deliveryLatencyMs: Math.floor(Math.random() * 800) + 700, // 700ms - 1500ms realistic carrier latency
    };
  });
}
