import {resources} from './catalog';
import {businessActions} from './actions';
const tableModules:Record<string,string>={profiles:'clients',user_roles:'access',service_price_history:'catalog',service_price_schedules:'catalog',service_options:'catalog',service_option_values:'catalog',carts:'orders',cart_items:'orders',payment_installments:'payments',payment_methods:'payments',payment_processing_settings:'payments',payment_provider_events:'payments',invoices_metadata:'invoices',quote_items:'invoices',promo_code_uses:'promotions',promotion_campaigns:'promotions',promotion_deliveries:'promotions',birthday_promotion_settings:'promotions',birthday_promotion_issues:'promotions',newsletter_deliveries:'newsletter',newsletter_optouts:'newsletter',notification_outbox:'settings',notifications:'communications',notification_preferences:'settings',seo_integrations:'seo',seo_observations:'seo',seo_indexnow_jobs:'seo',rate_limits:'audit',audit_logs:'audit',site_settings:'settings',business_settings:'settings'};
const rpcModules:Record<string,string>={admin_summary:'dashboard',admin_users:'access',checkout_options:'payments',price_schedule_health:'catalog',quote_payment_pricing:'payments',save_service_packages:'catalog',cancel_service_price:'catalog',admin_delete_service:'catalog',admin_delete_category:'catalog',save_payment_processing:'payments',preview_payment_processing:'payments',configure_bank_method:'payments',configure_aircash_method:'payments',mark_file_scanned:'orders',open_ticket:'support',personal_promotion_summary:'promotions',promotion_new_subscribers_ready:'promotions',set_promotion_new_subscribers:'promotions',set_discount_banner:'promotions',discount_banner:'promotions',seo_public_data:'seo',create_order:'orders',accept_quote:'invoices',reject_quote:'invoices',unsubscribe_newsletter:'newsletter'};
export function sourceModule(path:string,body?:Record<string,unknown>){
 const clean=new URL(path,'https://source.invalid').pathname;
 if(clean.startsWith('/rest/v1/rpc/')){const name=clean.slice(13);return businessActions.find(a=>a.source?.kind==='rpc'&&a.source.name===name)?.module||rpcModules[name]||null;}
 if(clean.startsWith('/rest/v1/')){const table=clean.slice(9);return resources.find(r=>r.source===table)?.module||tableModules[table]||null;}
 if(clean==='/functions/v1/admin-tools')return ({'portfolio-upload':'content',invite:'access','send-newsletter':'newsletter','process-newsletter':'newsletter','test-email':'settings',health:'settings'} as Record<string,string>)[String(body?.action)]||null;
 if(clean==='/functions/v1/promotions')return 'promotions';
 if(clean==='/functions/v1/upload'||clean==='/functions/v1/download')return 'orders';
 if(clean==='/functions/v1/portfolio-download')return 'content';
 if(clean==='/functions/v1/checkout')return 'payments';
 if(clean==='/functions/v1/contact')return 'support';
 if(clean==='/api/seo'||clean==='/api/indexnow')return 'seo';
 if(clean==='/api/webmail-sync')return 'email';
 if(clean.startsWith('/storage/v1/object/'))return clean.includes('promotion-images/')?'promotions':'payments';
 return null;
}

export function sourceWriting(path:string,method:string,body?:Record<string,unknown>){if(['GET','HEAD'].includes(method))return false;const p=new URL(path,'https://source.invalid').pathname;if(['/functions/v1/download','/functions/v1/portfolio-download'].includes(p))return false;if(p.startsWith('/functions/')&&body?.action==='health')return false;if(p==='/api/seo'&&body?.action==='audit')return false;if(p.startsWith('/rest/v1/rpc/')&&['admin_summary','admin_users','checkout_options','price_schedule_health','quote_payment_pricing','personal_promotion_summary','promotion_new_subscribers_ready','seo_public_data','discount_banner','registration_profile_ready'].includes(p.split('/').pop()!))return false;return true;}
