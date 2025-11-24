import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, ScrollView, Image, ActivityIndicator } from 'react-native';

export default function Home() {
  const [data, setData] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const obtenerDatos = async () => {
      try {
        const res = await fetch("https://thronesapi.com/api/v2/Characters");
        const json = await res.json();
        setData(json); // La API devuelve un array directamente
      } catch (err) {
        console.log('Error al obtener datos:', err);
        setError('No se pudieron cargar los personajes');
      } finally {
        setCargando(false);
      }
    };
    obtenerDatos();
  }, []);

  if (cargando) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#ffd700" />
        <Text>Cargando personajes...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.loader}>
        <Text style={{ color: 'red' }}>{error}</Text>
      </View>
    );
  }

  return (
    <ScrollView>
      <View style={styles.lista}>
        {data.map((character) => (
          <View key={character.id} style={styles.item}>
            <Image 
              source={{ uri: character.imageUrl }} 
              style={styles.imagen} 
            />
            <Text style={styles.nombre}>{character.fullName}</Text>
            <Text style={styles.titulo}>{character.title}</Text>
            <Text style={styles.familia}>Casa: {character.family}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lista: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    justifyContent: 'space-between',
    padding: 10,
  },
  item: {
    backgroundColor: '#2c2c2c',
    width: '48%',
    padding: 10,
    alignItems: 'center',
    marginBottom: 10,
    borderRadius: 8,
  },
  imagen: {
    width: 120,
    height: 120,
    resizeMode: 'cover',
    borderRadius: 60,
    marginBottom: 8,
  },
  nombre: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 4,
  },
  titulo: {
    fontSize: 12,
    color: '#ccc',
    fontStyle: 'italic',
    textAlign: 'center',
    marginBottom: 4,
  },
  familia: {
    fontSize: 12,
    color: '#ffd700',
    textAlign: 'center',
  },
});