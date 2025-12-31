import axios from 'axios';
import React, { createContext, useEffect, useState } from 'react'


const InventoryContext = createContext(null);

export const Inventoryprovider = ({children}) => {

    const [loading,setLoading]  = useState(true);
    const [inventorySummary,setInventorySummary] = useState(null);
    const [error,setError] = useState(null);

    useEffect(() => {
      
    const fetchInventoryDetails = async ()=>{
        try{
            setLoading(true);
            const baseUrl = import.meta.env.VITE_BACKEND_URL;

            const response = await axios.get(baseUrl+"/inventory/summary");
            setInventorySummary(response.data);
        }
        catch(err){
            console.log(err);
            setError(err);
        }
        finally{
            setLoading(false);
        }
    }

    fetchInventoryDetails();
     
    }, [])
    
  return (
    <InventoryContext.Provider
    value={
        {
            loading,
            error,
            inventorySummary
        }
    }>
        {children}
    </InventoryContext.Provider>
  )
}

export default InventoryContext