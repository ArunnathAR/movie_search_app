import React from 'react'

const Search = ({searchTerm,setSearchTerm}) =>{
    return (
        <div className="search">
            <div>
                <img src="search.svg" alt="search"/>
            <input tpe="text" placeholder="Search through 500+ movies"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            />
            </div>
            
        </div>
    )
}
export default Search;

