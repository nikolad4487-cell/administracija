'use client';
import {createContext,useContext} from 'react';
export const WorkspaceAccessContext=createContext({canManageProject:false});
export const useWorkspaceAccess=()=>useContext(WorkspaceAccessContext);
