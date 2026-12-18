// Transactional emails: small, self-contained HTML with matching plain text.
import {categories,interests,partnerSolutions} from '../../assets/js/demo-day-application-schema.mjs';
export const BOOKING_URL='https://global.wistudi.com/demo-day-2026/apply/booking/';
export const APPLICATION_URL='https://global.wistudi.com/demo-day-2026/apply/';
export const APPLICATION_MAIL_VERSION='20261218-booking-v3';
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const display=(v,empty='Not provided')=>String(v??'').trim()||empty;
const p=value=>'<p style="margin:0 0 16px;line-height:1.6;color:#33303b">'+escape(value)+'</p>';
const h=value=>'<h1 style="font-size:25px;line-height:1.3;margin:0 0 16px;color:#211831;font-weight:700">'+escape(value)+'</h1>';
const section=(title,rows,empty='Not provided')=>'<h2 style="font-size:16px;margin:24px 0 8px;color:#211831">'+escape(title)+'</h2><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e8e3ee;border-collapse:collapse;table-layout:fixed">'+rows.map(([label,value])=>'<tr><td width="38%" valign="top" style="padding:9px 12px;background:#f8f7fa;border-bottom:1px solid #e8e3ee;font-size:14px;color:#5a5264;overflow-wrap:anywhere">'+escape(label)+'</td><td valign="top" style="padding:9px 12px;border-bottom:1px solid #e8e3ee;font-size:14px;color:#211831;overflow-wrap:anywhere;word-wrap:break-word;white-space:pre-wrap">'+escape(display(value,empty))+'</td></tr>').join('')+'</table>';
const textSection=(title,rows,empty='Not provided')=>title+'\n'+rows.map(([label,value])=>label+': '+display(value,empty)).join('\n');
const link=(url,label)=>'<a href="'+escape(url)+'" style="color:#6430b5;text-decoration:underline">'+escape(label)+'</a>';
const booking=(url,button,caption)=>'<div style="margin:24px 0 12px"><a href="'+escape(url)+'" style="display:inline-block;background:#6d28d9;color:#ffffff;text-decoration:none;padding:12px 22px;font-weight:bold;border-radius:5px">'+escape(button)+'</a></div>'+p(caption)+'<p style="font-size:14px;margin:0 0 16px;overflow-wrap:anywhere">'+link(url,url)+'</p>';
const wrap=(lang,body,footer)=>'<!doctype html><html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Wistudi</title></head><body style="margin:0;padding:0;background:#f5f4f7;color:#211831;font-family:Arial,Helvetica,sans-serif;font-size:16px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:18px 10px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;background:#fff;border:1px solid #e8e3ee"><tr><td style="border-top:4px solid #6d28d9;padding:20px 24px;border-bottom:1px solid #e8e3ee;font-size:23px;font-weight:bold;color:#5325a3">Wistudi</td></tr><tr><td style="padding:24px">'+body+'</td></tr><tr><td style="padding:16px 24px;border-top:1px solid #e8e3ee;color:#625a6c;font-size:12px;line-height:1.5">'+escape(footer)+'</td></tr></table></td></tr></table></body></html>';
const timing={now:'As soon as possible',month:'Within the next month',quarter:'Within 1–3 months',halfyear:'Within 3–6 months',exploring:'Currently exploring'};
const languages={en:'English',vi:'Vietnamese',other:'Other'};
const sources={direct:'Direct',participants:'Participants page',partners:'Partners page',qr:'QR code',email:'Email'};
export function applicationMessages(a,id,createdAt){
 const c=categories.find(x=>x.id===a.category);
 const vi=a.locale==='vi';
 const l=vi?'vi':'en';
 const empty=vi?'Không cung cấp':'Not provided';
 const greeting=vi?'Xin chào '+a.name+',':'Hi '+a.name+',';
 const title=vi?'Cảm ơn bạn đã gửi hồ sơ!':'Thank you for your application';
 const intro=vi?'Wistudi đã nhận được hồ sơ đăng ký hợp tác của bạn. Đội ngũ chúng tôi sẽ xem xét thông tin và liên hệ để trao đổi về các bước tiếp theo.':'We have received your application to work with Wistudi. Our team will review your information and get in touch about the next steps.';
 const bookingUrl=vi?BOOKING_URL:BOOKING_URL+'?lang=en';
 const bookLabel=vi?'Đặt lịch trao đổi':'Book a meeting';
 const bookCaption=vi?'Nếu bạn chưa đặt lịch, bạn có thể chọn thời gian phù hợp để trao đổi trực tuyến 30 phút với đội ngũ Wistudi. Nếu đã đặt lịch, bạn không cần đặt lại.':'If you have not booked a meeting yet, you can choose a convenient time for a 30-minute online conversation with our team. If you already booked, no further booking is needed.';
 const summaryTitle=vi?'Tóm tắt hồ sơ':'Your application summary';
 const summary=[[vi?'Họ và tên':'Name',a.name],[vi?'Tổ chức':'Organisation',a.organisation],[vi?'Loại hình':'Category',c[l]],[vi?'Quốc gia':'Country',a.country],[vi?'Mã hồ sơ':'Application reference',id]];
 const applicantText=[title,greeting,intro,textSection(summaryTitle,summary,empty),bookCaption,bookingUrl,'Wistudi'].join('\n\n');
 const applicantHtml=wrap(l,h(title)+p(greeting)+p(intro)+section(summaryTitle,summary,empty)+booking(bookingUrl,bookLabel,bookCaption),vi?'Wistudi · Email xác nhận hồ sơ đăng ký hợp tác':'Wistudi · Application confirmation');
 const groups=[
 ['Contact details',[['Name',a.name],['Email',a.email],['Phone / WhatsApp / Zalo',a.phone],['Country',a.country],['Job title / position',a.role],['Preferred communication language',a.language==='other'?(a.language_other||'Other'):languages[a.language]],['Other language',a.language_other]]],
 ['Organisation details',[['Organisation',a.organisation],['Category',c.en],['Website',a.website],...c.questions.map(q=>[q.en,a.answers[q.id]])]],
 ['Wistudi interests',[['Selected solutions',a.interests.map(i=>interests.find(x=>x.id===i)?.en||i).join('; ')||'None selected']]],
 ['Partner learning solutions',[['Selected partners',(a.partner_interests||[]).map(i=>i==='other'?'Other':partnerSolutions.find(x=>x.id===i)?.name||i).join('; ')||'None selected'],['Other requested solution',a.partner_other]]],
 ['Submission details',[['Application reference',id],['Submitted at (UTC)',createdAt],['Source',sources[a.source]||a.source],['How they heard about Wistudi',a.referral],['When they want to start',timing[a.timeline]||a.timeline],['Form language',languages[a.locale]],['Consent to contact',a.consent?'Yes':'No'],['Additional information',a.notes]]]
 ];
 const staffIntro='A new application to work with Wistudi has been received.';
 const staffText=['New application',a.name+' — '+display(a.organisation),staffIntro,...groups.map(([heading,rows])=>textSection(heading,rows)),'Application form: '+APPLICATION_URL,'Booking scheduler: '+BOOKING_URL,'Wistudi · Internal notification'].join('\n\n');
 const staffHtml=wrap('en',h(a.name)+p(display(a.organisation)+' · '+c.en)+p(staffIntro)+groups.map(([heading,rows])=>section(heading,rows)).join('')+'<p style="margin:24px 0 0;font-size:14px">'+link(APPLICATION_URL,'Open application form')+' &nbsp;·&nbsp; '+link(BOOKING_URL,'Open booking scheduler')+'</p>','Wistudi · Internal application notification');
 return {applicant:{subject:vi?'Đã nhận hồ sơ đăng ký hợp tác của bạn':'Application received',text:applicantText,html:applicantHtml},staff:{subject:'New application',text:staffText,html:staffHtml}};
}
