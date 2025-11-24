import React, { useEffect, useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image
} from 'react-native';
import { collection, addDoc, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { auth, db } from '../firebase/firebaseConfig';

export default function Original() {
  const [personajes, setPersonajes] = useState([]);
  const [personajeSecreto, setPersonajeSecreto] = useState(null);
  const [pistas, setPistas] = useState([]);
  const [intentos, setIntentos] = useState(0);
  const [juegoIniciado, setJuegoIniciado] = useState(false);
  const [juegoTerminado, setJuegoTerminado] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mejoresPuntajes, setMejoresPuntajes] = useState([]);
  const [mostrarRanking, setMostrarRanking] = useState(false);
  const [opcionesPersonajes, setOpcionesPersonajes] = useState([]);

  const userId = auth.currentUser?.uid;
  const userName = auth.currentUser?.email?.split('@')[0] || 'Anónimo';

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      // Cargar personajes de la API
      const res = await fetch("https://thronesapi.com/api/v2/Characters");
      const json = await res.json();
      setPersonajes(json);
      
      // Cargar mejores puntajes
      await cargarMejoresPuntajes();
      
      setLoading(false);
    } catch (error) {
      console.error("Error cargando datos:", error);
      Alert.alert("Error", "No se pudieron cargar los datos");
      setLoading(false);
    }
  };

  const cargarMejoresPuntajes = async () => {
    try {
      const q = query(
        collection(db, 'puntajes'),
        orderBy('intentos', 'asc'),
        limit(10)
      );
      
      const querySnapshot = await getDocs(q);
      const puntajes = [];
      
      querySnapshot.forEach((doc) => {
        puntajes.push(doc.data());
      });
      
      setMejoresPuntajes(puntajes);
    } catch (error) {
      console.error("Error cargando puntajes:", error);
    }
  };

  const iniciarJuego = () => {
    // Seleccionar personaje aleatorio
    const personajeAleatorio = personajes[Math.floor(Math.random() * personajes.length)];
    setPersonajeSecreto(personajeAleatorio);
    
    // Generar opciones de personajes (3 incorrectos + 1 correcto)
    const incorrectos = personajes
      .filter(p => p.id !== personajeAleatorio.id)
      .sort(() => 0.5 - Math.random())
      .slice(0, 3);
    
    const opciones = [...incorrectos, personajeAleatorio].sort(() => 0.5 - Math.random());
    setOpcionesPersonajes(opciones);
    
    setPistas([]);
    setIntentos(0);
    setJuegoIniciado(true);
    setJuegoTerminado(false);
  };

  const revelarPista = () => {
    if (!personajeSecreto) return;
    
    const todasLasPistas = [
      `Casa: ${personajeSecreto.family}`,
      `Primera letra: ${personajeSecreto.firstName.charAt(0)}`,
      `Título: ${personajeSecreto.title}`,
      `Apellido: ${personajeSecreto.lastName}`,
    ];
    
    if (pistas.length < todasLasPistas.length) {
      setPistas([...pistas, todasLasPistas[pistas.length]]);
      setIntentos(intentos + 1);
    }
  };

  const adivinarPersonaje = async (personaje) => {
    if (!personajeSecreto) return;
    
    const intentosActuales = intentos + 1;
    setIntentos(intentosActuales);
    
    if (personaje.id === personajeSecreto.id) {
      // ¡GANÓ!
      setJuegoTerminado(true);
      
      // Guardar puntaje en Firestore
      try {
        await addDoc(collection(db, 'puntajes'), {
          usuario: userName,
          userId: userId,
          intentos: intentosActuales,
          personaje: personajeSecreto.fullName,
          fecha: new Date().toISOString()
        });
        
        Alert.alert(
          "🎉 ¡Correcto!", 
          `¡Adivinaste a ${personajeSecreto.fullName} en ${intentosActuales} intentos!`,
          [
            { text: "Ver Ranking", onPress: () => { cargarMejoresPuntajes(); setMostrarRanking(true); }},
            { text: "Jugar de nuevo", onPress: iniciarJuego }
          ]
        );
      } catch (error) {
        console.error("Error guardando puntaje:", error);
        Alert.alert("¡Ganaste!", `Adivinaste en ${intentosActuales} intentos`);
      }
      
    } else {
      // Perdió
      Alert.alert("❌ Incorrecto", "Intenta de nuevo o pide otra pista");
    }
  };

  const rendirme = () => {
    Alert.alert(
      "¿Rendirse?",
      `El personaje era: ${personajeSecreto?.fullName}`,
      [
        { text: "Jugar de nuevo", onPress: iniciarJuego },
        { text: "Cancelar", style: "cancel" }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#ffd700" />
        <Text style={styles.loadingText}>Cargando juego...</Text>
      </View>
    );
  }

  // Vista de ranking
  if (mostrarRanking) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>🏆 Mejores Puntajes</Text>
          <Text style={styles.subtitle}>Menos intentos = Mejor</Text>
        </View>

        <View style={styles.rankingContainer}>
          {mejoresPuntajes.length === 0 ? (
            <Text style={styles.noDataText}>¡Sé el primero en jugar!</Text>
          ) : (
            mejoresPuntajes.map((puntaje, index) => (
              <View key={index} style={styles.rankingItem}>
                <Text style={styles.rankingPosition}>#{index + 1}</Text>
                <View style={styles.rankingInfo}>
                  <Text style={styles.rankingName}>{puntaje.usuario}</Text>
                  <Text style={styles.rankingPersonaje}>Adivinó: {puntaje.personaje}</Text>
                </View>
                <Text style={styles.rankingIntentos}>{puntaje.intentos} intentos</Text>
              </View>
            ))
          )}
        </View>

        <TouchableOpacity 
          style={styles.mainButton}
          onPress={() => setMostrarRanking(false)}
        >
          <Text style={styles.mainButtonText}>← Volver al Juego</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Vista principal del juego
  if (!juegoIniciado) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>🎭 Adivina el Personaje</Text>
          <Text style={styles.subtitle}>¿Puedes adivinar quién es con las pistas?</Text>
        </View>

        <View style={styles.menuContainer}>
          <Text style={styles.instrucciones}>
            🎯 CÓMO JUGAR:{'\n\n'}
            • Se elegirá un personaje secreto de Game of Thrones{'\n'}
            • Puedes pedir pistas o intentar adivinar directamente{'\n'}
            • Menos intentos = Mejor puntaje{'\n'}
            • ¡Compite con otros jugadores!
          </Text>

          <TouchableOpacity 
            style={styles.mainButton}
            onPress={iniciarJuego}
          >
            <Text style={styles.mainButtonText}>🎮 Iniciar Juego</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.secondaryButton}
            onPress={() => { cargarMejoresPuntajes(); setMostrarRanking(true); }}
          >
            <Text style={styles.secondaryButtonText}>🏆 Ver Ranking</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Vista del juego en progreso
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🎭 ¿Quién soy?</Text>
        <Text style={styles.intentosText}>Intentos: {intentos}</Text>
      </View>

      {/* Área de pistas */}
      <View style={styles.pistasContainer}>
        <Text style={styles.pistasTitle}>🔍 Pistas reveladas:</Text>
        {pistas.length === 0 ? (
          <Text style={styles.noPistasText}>Aún no hay pistas. ¡Pide una o adivina directamente!</Text>
        ) : (
          pistas.map((pista, index) => (
            <View key={index} style={styles.pistaItem}>
              <Text style={styles.pistaText}>• {pista}</Text>
            </View>
          ))
        )}
      </View>

      {/* Botón de pista */}
      {pistas.length < 4 && (
        <TouchableOpacity 
          style={styles.pistaButton}
          onPress={revelarPista}
        >
          <Text style={styles.pistaButtonText}>
            💡 Revelar Pista ({pistas.length}/4)
          </Text>
        </TouchableOpacity>
      )}

      {/* Opciones de personajes */}
      <View style={styles.opcionesContainer}>
        <Text style={styles.opcionesTitle}>Selecciona quién crees que es:</Text>
        {opcionesPersonajes.map((personaje) => (
          <TouchableOpacity 
            key={personaje.id}
            style={styles.opcionCard}
            onPress={() => adivinarPersonaje(personaje)}
          >
            <Image 
              source={{ uri: personaje.imageUrl }}
              style={styles.opcionImage}
            />
            <Text style={styles.opcionName}>{personaje.fullName}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Botones inferiores */}
      <View style={styles.botonesInferiores}>
        <TouchableOpacity 
          style={styles.rendirseButton}
          onPress={rendirme}
        >
          <Text style={styles.rendirseButtonText}>❌ Rendirse</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.nuevoJuegoButton}
          onPress={iniciarJuego}
        >
          <Text style={styles.nuevoJuegoButtonText}>🔄 Nuevo Juego</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
  },
  loadingText: {
    color: '#fff',
    marginTop: 10,
    fontSize: 16,
  },
  header: {
    padding: 20,
    paddingTop: 50,
    backgroundColor: '#2c2c2c',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffd700',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#ccc',
    textAlign: 'center',
  },
  intentosText: {
    fontSize: 18,
    color: '#ff4444',
    fontWeight: 'bold',
    marginTop: 5,
  },
  menuContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  instrucciones: {
    fontSize: 16,
    color: '#fff',
    backgroundColor: '#2c2c2c',
    padding: 20,
    borderRadius: 10,
    marginBottom: 30,
    lineHeight: 24,
  },
  mainButton: {
    backgroundColor: '#ffd700',
    padding: 18,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 15,
  },
  mainButtonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
  secondaryButton: {
    backgroundColor: '#444',
    padding: 18,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  pistasContainer: {
    margin: 20,
    padding: 15,
    backgroundColor: '#2c2c2c',
    borderRadius: 10,
    minHeight: 120,
  },
  pistasTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffd700',
    marginBottom: 10,
  },
  noPistasText: {
    color: '#999',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 10,
  },
  pistaItem: {
    backgroundColor: '#1a1a1a',
    padding: 10,
    borderRadius: 5,
    marginBottom: 8,
  },
  pistaText: {
    color: '#fff',
    fontSize: 16,
  },
  pistaButton: {
    backgroundColor: '#4a90e2',
    marginHorizontal: 20,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
  },
  pistaButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  opcionesContainer: {
    paddingHorizontal: 20,
  },
  opcionesTitle: {
    fontSize: 16,
    color: '#ccc',
    marginBottom: 15,
    textAlign: 'center',
  },
  opcionCard: {
    flexDirection: 'row',
    backgroundColor: '#2c2c2c',
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#444',
  },
  opcionImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 15,
  },
  opcionName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  botonesInferiores: {
    flexDirection: 'row',
    padding: 20,
    gap: 10,
  },
  rendirseButton: {
    flex: 1,
    backgroundColor: '#ff4444',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  rendirseButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  nuevoJuegoButton: {
    flex: 1,
    backgroundColor: '#444',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  nuevoJuegoButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  rankingContainer: {
    flex: 1,
    padding: 20,
  },
  rankingItem: {
    flexDirection: 'row',
    backgroundColor: '#2c2c2c',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    alignItems: 'center',
  },
  rankingPosition: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffd700',
    width: 50,
  },
  rankingInfo: {
    flex: 1,
  },
  rankingName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 3,
  },
  rankingPersonaje: {
    fontSize: 12,
    color: '#ccc',
  },
  rankingIntentos: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4a90e2',
  },
  noDataText: {
    color: '#ccc',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 50,
  },
});