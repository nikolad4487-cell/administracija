'use client';
import {useWorkspaceAccess} from '../workspace-context';
import Link from 'next/link';
import {Link2,ArrowRight} from 'lucide-react';
export default function ConnectionNotice({projectId}:{projectId:string}){const {canManageProject}=useWorkspaceAccess();return <section className="work-panel connection-notice" role="status"><div className="connection-notice-icon"><Link2 size={26}/></div><div><h2>Povežite FormaPoint s ovim projektom</h2><p>Za prikaz i uređivanje FormaPoint podataka upravitelj treba jednom odobriti projektnu vezu. Nakon toga radite kroz AdmiNova module.</p>{canManageProject?<Link className="button" href={'/workspace?project='+projectId+'&view=connections'}>Otvori povezivanje <ArrowRight size={16}/></Link>:<p>Zatražite povezivanje od upravitelja ovog projekta.</p>}</div></section>;}
