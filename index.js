import { Server } from "socket.io"
import { createServer } from "http"

const websockets = []

const usersGeoJSONCollection = {
	type: "FeatureCollection",
	features: [],
}

const httpServer = createServer()
const io = new Server( httpServer, {
	cors: {
		origin: "*",
		methods: [ "GET", "POST" ],
	}
} )

httpServer.listen( 3_000, () => {

	console.log( "Server listening on port 3000" )
} )

io.on( "connection", websocket => {

	websockets.push( websocket )
	
	// Yangi ulanishda mavjud userlar ro'yxatini yuborish
	if ( usersGeoJSONCollection.features.length > 0 ) {
		websocket.emit( "existing_users", usersGeoJSONCollection )
	}

	websocket.on( "new_user", user => {

		const userGeoJSON = {
			type: "Feature",
			properties: {
				username: user.username,
				avatar: user.avatar,
			},
			geometry: {
				type: "Point",
				coordinates: user.coordinates,
			}
		}

		// Agar 100 tadan ko'p user bo'lsa, eng birinchisini olib tashlash
		if (usersGeoJSONCollection.features.length >= 100) {
			const removedUser = usersGeoJSONCollection.features.shift()
			
			// Barcha clientlarga olib tashlangan user haqida xabar yuborish
			for (const _websocket of websockets) {
				_websocket.emit("user_removed", removedUser)
			}
		}

		usersGeoJSONCollection.features.push( userGeoJSON )


		websocket.emit( "new_user", usersGeoJSONCollection )

		for ( const _websocket of websockets ) {

			if ( websocket.id !== _websocket.id ) {

				_websocket.emit( "new_user", userGeoJSON )
			}
		}
	} )

	// Handle private messages
	websocket.on("private_message", ({ targetUsername, message, fromUser }) => {
		for (const _websocket of websockets) {
			if (_websocket.id !== websocket.id) {
				_websocket.emit("private_message_received", {
					fromUser,
					message,
					targetUsername
				})
			}
		}
	})

	// Handle user disconnect
	websocket.on("disconnect", () => {
		// Remove from websockets array
		const index = websockets.indexOf(websocket)
		if (index > -1) {
			websockets.splice(index, 1)
		}
	})
} )
