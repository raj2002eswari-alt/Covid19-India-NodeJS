const express = require("express")
const {open} = require("sqlite")
const sqlite3 = require("sqlite3")
const path = require("path")
const app = express()
app.use(express.json())

let db = null 
const dbPath = path.join(__dirname, 'covid19India.db')

const intializeDBAndServer = async () =>{
  try {
    db = await open ({
      filename: dbPath,
      driver: sqlite3.Database
    })
    app.listen(3000, ()=>{
      console.log('Server Runnig at http://localhost:3000/')
    })
  }
  catch (e) {
    console.log(`Db Error ${e.message}`)
    process.exit(1)
  }
}
intializeDBAndServer();

const stateObjectToResponseObject = dbObject => {
  return {
    stateId: dbObject.state_id,
    stateName: dbObject.state_name,
    population: dbObject.population
  }
}

const districtObjectToResposeObject = dbObject => {
  return {
    districtId: dbObject.district_id,
    districtName: dbObject.district_name,
    stateId: dbObject.state_id,
    cases: dbObject.cases,
    cured: dbObject.cured,
    active: dbObject.active,
    deaths: dbObject.deaths
  }
}

//api1 
app.get('/states/', async (req, res) => {
  const getAllStatesQuery = `
    select
      *
    from
      state
    order by 
      state_id
  ;`
  const allStates = await db.all(getAllStatesQuery)
  res.send(allStates.map(state => stateObjectToResponseObject(state)))
})

//api2
app.get('/states/:stateId/', async (req, res) => {
  const {stateId} = req.params
  const getAllStatesQuery = `
    select
      *
    from
      state
    where 
      state_id = '${stateId}'
  ;`
  const allStates = await db.get(getAllStatesQuery)
  res.send(stateObjectToResponseObject(allStates))
})

//api3 
app.post('/districts/', async (req, res) => {
  const {districtName, stateId, cases, cured, active, deaths} = req.body
  const postDistrictQuery = `
    insert into 
      district(district_name, state_id, cases, cured, active, deaths)
    values ('${districtName}', '${stateId}', '${cases}', '${cured}', '${active}', '${deaths}');
  ;`
  await db.run(postDistrictQuery)
  res.send('District Successfully Added')
})

//api4
app.get('/districts/:districtId/', async (req, res) => {
  const {districtId} = req.params
  const getAllDistrictQuery = `
    select
      *
    from
      district
    where 
      district_id = '${districtId}'
  ;`
  const allDistrict = await db.get(getAllDistrictQuery)
  res.send(districtObjectToResposeObject(allDistrict))
})

//api5
app.delete('/districts/:districtId/', async (req, res) => {
  const {districtId} = req.params
  const deleteDistrictQuery = `
    delete from
      district
    where 
      district_id = '${districtId}'
  ;`
  await db.get(deleteDistrictQuery)
  res.send('District Removed')
})

//api6
app.put('/districts/:districtId/', async (req, res) => {
  const {districtId} = req.params
  const {districtName, stateId, cases, cured, active, deaths} = req.body
  const putAllDistrictQuery = `
    update
      district
    set 
      district_name ='${districtName}',
      state_id = '${stateId}',
      cases = '${cases}',
      cured = '${cured}',
      active = '${active}',
      deaths = '${deaths}'

    where 
      district_id = '${districtId}'
  ;`
  await db.run(putAllDistrictQuery)
  res.send('District Details Updated')
})

//api7
app.get('/states/:stateId/stats/', async (req, res) => {
  const {stateId} = req.params
  const getTotalCountQuery = `
    select
      SUM(cases) as totalCases,
      SUM(cured) as totalCured,
      SUM(active) as totalActive,
      SUM(deaths) as totalDeaths
    from
      district
    where 
      state_id = '${stateId}'
  ;`
  const allStates = await db.get(getTotalCountQuery)
  res.send(allStates)
})

//api8
app.get('/districts/:districtId/details/', async (req, res) => {
  const {districtId} = req.params
  const getDistrictQuery = `
    select
      state_id
    from
      district
    where 
      district_id = '${districtId}'
  ;`
  const districtIdResponse = await db.get(getDistrictQuery)

  const getStateQuery = `
    select
      state_name as stateName
    from
      state
    where 
      state_id = ${districtIdResponse.state_id}
  ;`
  const stateName = await db.get(getStateQuery)
  res.send(stateName)
})
module.exports = app
