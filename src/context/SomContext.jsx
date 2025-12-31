import axios from 'axios';
import React, { createContext, useEffect, useState } from 'react'

const SomContext = createContext(null);

export const SomProvider = ({children}) => {
    const [loading,setLoading] = useState(true);
    const [somSummary,setSomSummary] = useState(null);
    const [somComputers,setSomComputers] = useState(null);
    const [somRemoteOffices, setSomRemoteOffices] = useState(null);
    const [error, setError] = useState(null);

    useEffect(()=>{
     
         const fetchSomData = async()=>{
              try {
            setLoading(true);

            const baseUrl = import.meta.env.VITE_BACKEND_URL;

            const [summaryRes , computersRes, roRes] = await Promise.all([
                axios.get(baseUrl + "/som/summary"),
                axios.get(baseUrl + "/som/computers"),
                axios.get(baseUrl + "/som/remote-offices"),
            ])

           
        setSomSummary(summaryRes.data);
        setSomComputers(computersRes.data);
        setSomRemoteOffices(roRes.data);
        
       } catch (err) {
        console.error(err);
        setError(err);
       }
       finally {
        setLoading(false);
      }
    }
      fetchSomData();
    },[])

  return (
    <SomContext.Provider
    value={{
        loading,
        somSummary,
        somComputers,
        somRemoteOffices,
        error,
    }}>
        {children}
    </SomContext.Provider>
  )
}

export default SomContext