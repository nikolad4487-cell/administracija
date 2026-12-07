export type PortfolioReadiness={ready:boolean;maxBytes:number;legacyMaxBytes:number};
export const PORTFOLIO_ACTIVATION_MESSAGE='Za prijenos svih vrsta datoteka do 50 MB još treba objaviti FormaPoint funkcije. SQL sam nije dovoljan. Do aktivacije dostupan je samo postojeći PDF prijenos do 20 MiB.';
export async function portfolioReadiness(projectId:string,signal?:AbortSignal):Promise<PortfolioReadiness>{
 const response=await fetch(`/api/v1/projects/${projectId}/portfolio/uploads`,{cache:'no-store',signal});
 const value=await response.json();if(!response.ok)throw Error(value.error||'Nije moguće provjeriti Portfolio prijenos.');
 if(typeof value.ready!=='boolean'||!Number.isSafeInteger(value.maxBytes)||!Number.isSafeInteger(value.legacyMaxBytes))throw Error('Izvor nije potvrdio dostupnost Portfolija.');
 return value;
}
