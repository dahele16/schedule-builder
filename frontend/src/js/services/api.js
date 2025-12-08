export async function fetchSchedules(subjects) {
  try {
    const response = await fetch('http://127.0.0.1:8000/schedules', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(subjects)
    });
    return await response.json();
  } catch (error) {
    console.error("Error fetching schedules:", error);
    throw error;
  }
}

// ---

export async function handleLogin(username, password) {
  console.log("Entro a la funcion de handle login");
  const formData = new URLSearchParams();
  formData.append('username', username);
  formData.append('password', password);
  const backendUrl = 'http://127.0.0.1:8000/token';

  try {
    const response = await fetch(backendUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded' 
      },
      body: formData.toString()
    });

    const data = await response.json();

    if (response.ok) {
      // Manejo del éxito: Guardar token y cambiar la vista
      sessionStorage.setItem('authToken', data.access_token);
      checkAuthAndRender(); // Asumiendo que esta función está definida globalmente
    } else {
      // Manejo del error: Mostrar mensaje de credenciales incorrectas
      console.error('Login fallido:', data.detail);
    }
  } catch (error) {
    console.error('Error de conexión:', error);
  }
}