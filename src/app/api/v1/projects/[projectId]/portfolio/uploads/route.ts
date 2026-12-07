import {portfolioUploads} from '@/lib/server/integrations/portfolio-uploads';
export const dynamic='force-dynamic';
export const maxDuration=60;
export const POST=async(request:Request,context:{params:Promise<{projectId:string}>})=>portfolioUploads(request,(await context.params).projectId);

export const GET=POST;
